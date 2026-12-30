import { createHash, randomBytes, timingSafeEqual } from 'node:crypto'

export class SpaceTenError extends Error {
  constructor(status, code, message) {
    super(message)
    this.name = 'SpaceTenError'
    this.status = status
    this.code = code
  }
}

const callbackLifetime = 10 * 60_000
const base64url = () => randomBytes(32).toString('base64url')

export class SpaceTen {
  constructor({origin, clientId, clientSecret, redirectUri, fetchImpl = globalThis.fetch, allowHttpLoopback = false}) {
    const url = new URL(origin)
    const callback = new URL(redirectUri)
    const local = allowHttpLoopback && url.protocol === 'http:' && ['localhost','127.0.0.1','[::1]'].includes(url.hostname)
    if ((!local && url.protocol !== 'https:') || url.username || url.password || url.href !== url.origin + '/') {
      throw new TypeError('Set the SpaceTen HTTPS origin.')
    }
    const localCallback = local && callback.protocol === 'http:' && callback.hostname === 'localhost' && callback.origin !== url.origin
    if (!clientId || !clientSecret || callback.username || callback.password || callback.hash ||
        (callback.protocol !== 'https:' && !localCallback)) {
      throw new TypeError('Set a client ID, server-side secret and the registered HTTPS callback.')
    }
    this.origin = url.origin
    this.clientId = clientId
    this.redirectUri = redirectUri
    this.fetch = fetchImpl
    this.basic = 'Basic ' + Buffer.from(
      encodeURIComponent(clientId) + ':' + encodeURIComponent(clientSecret),
    ).toString('base64')
  }

  begin(scopes = ['profile']) {
    const state = base64url()
    const verifier = base64url()
    const challenge = createHash('sha256').update(verifier).digest('base64url')
    const transaction = {state, verifier, issuedAt:Date.now()}
    const url = new URL('/api/v1/oauth/authorize', this.origin)
    url.search = new URLSearchParams({
      client_id:this.clientId, redirect_uri:this.redirectUri, response_type:'code',
      code_challenge:challenge, code_challenge_method:'S256', state, scope:scopes.join(' '),
    }).toString()
    return {url:url.href, transaction}
  }

  async complete(params, transaction) {
    const state = params.get('state') || ''
    const stateBytes = Buffer.from(state)
    const expected = Buffer.from(transaction?.state || '')
    const age = Date.now() - (transaction?.issuedAt ?? 0)
    if (!expected.length || params.getAll('state').length !== 1 || stateBytes.length !== expected.length ||
        !timingSafeEqual(stateBytes, expected) || age < 0 || age > callbackLifetime) {
      throw new SpaceTenError(400, 'invalid_state', 'SpaceTen sign-in expired or could not be verified.')
    }
    const failure = params.get('error')
    if (failure) throw new SpaceTenError(400, failure, 'SpaceTen sign-in did not complete.')
    if (params.getAll('code').length !== 1) {
      throw new SpaceTenError(400, 'invalid_code', 'The SpaceTen callback must contain one code.')
    }
    return this.form('token', {
      grant_type:'authorization_code', code:params.get('code'),
      redirect_uri:this.redirectUri, code_verifier:transaction.verifier,
    })
  }

  async form(path, fields) {
    const response = await this.fetch(this.origin + '/api/v1/oauth/' + path, {
      method:'POST', redirect:'error', headers:{Authorization:this.basic},
      body:new URLSearchParams(fields),
    })
    return this.read(response)
  }

  async read(response) {
    const content = await response.json().catch(() => null)
    if (!response.ok) {
      throw new SpaceTenError(response.status, content?.error || 'request_failed',
        typeof content?.detail === 'string' ? content.detail : 'SpaceTen returned HTTP ' + response.status + '.')
    }
    return content
  }

  async request(path, token, method = 'GET', body, binary = false) {
    if (!token) throw new SpaceTenError(401, 'missing_token', 'Sign in with SpaceTen to continue.')
    const headers = {Authorization:'Bearer ' + token}
    if (body !== undefined) headers['Content-Type'] = 'application/json'
    const response = await this.fetch(this.origin + '/api/v1/oauth/' + path, {
      method, headers, redirect:'error', body:body === undefined ? undefined : JSON.stringify(body),
    })
    if (response.ok && binary) return response
    return this.read(response)
  }

  async status(token) {
    try {
      return await this.request('status', token)
    } catch (error) {
      if (error instanceof SpaceTenError && error.status === 401) return {authorized:false, scopes:[]}
      throw error
    }
  }

  profile(token) { return this.request('profile', token) }
  avatar(token) { return this.request('avatar', token, 'GET', undefined, true) }
  friends(token, page = 1) { return this.request('friends?page=' + encodeURIComponent(page), token) }
  settings(token) { return this.request('data/settings', token) }
  saveSettings(token, settings) { return this.request('data/settings', token, 'PUT', settings) }
  gameData(token) { return this.request('data/game-data', token) }
  saveGameData(token, gameData) { return this.request('data/game-data', token, 'PUT', gameData) }
  achievements(token) { return this.request('achievements', token) }
  unlock(token, key) { return this.request('achievements', token, 'POST', {key}) }
  revoke(token) { return this.form('revoke', {token}) }

  async signOut(token, destroyAppSession) {
    try {
      if (token) await this.revoke(token)
    } finally {
      await destroyAppSession()
    }
  }
}
