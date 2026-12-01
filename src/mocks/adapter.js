/**
 * Axios adapter that answers requests with the MSW handlers in-process.
 *
 * Why not the MSW service worker? Service workers don't run on plain http (e.g. opening
 * the dev server from a phone via the LAN IP) and are often bypassed inside iframes
 * (mobile simulators / previews). Running the same handlers inside axios works everywhere.
 */
import axios, { AxiosError } from 'axios'
import { getResponse } from 'msw'
import { handlers } from './handlers'

function toRequest(config) {
  const url = new URL(axios.getUri(config), window.location.origin)
  const method = (config.method || 'get').toUpperCase()
  const headers = new Headers()
  Object.entries(config.headers?.toJSON ? config.headers.toJSON() : config.headers || {}).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== false) headers.set(k, String(v))
  })
  const body = ['GET', 'HEAD'].includes(method) ? undefined : config.data
  // let the Request set the multipart boundary itself
  if (body instanceof FormData) headers.delete('Content-Type')
  return new Request(url, { method, headers, body })
}

export async function mockAdapter(config) {
  const request = toRequest(config)
  const res = await getResponse(handlers, request)

  if (config.data instanceof FormData && config.onUploadProgress) {
    config.onUploadProgress({ loaded: 1, total: 1, progress: 1 })
  }

  if (!res) {
    throw new AxiosError(`[mock api] No handler for ${request.method} ${request.url}`, AxiosError.ERR_NETWORK, config)
  }

  const data = config.responseType === 'blob' && res.ok ? await res.blob() : await res.text()
  const response = {
    data,
    status: res.status,
    statusText: res.statusText,
    headers: Object.fromEntries(res.headers.entries()),
    config,
    request: {},
  }

  const validate = config.validateStatus || ((s) => s >= 200 && s < 300)
  if (validate(response.status)) return response
  throw new AxiosError(
    `Request failed with status code ${response.status}`,
    response.status >= 500 ? AxiosError.ERR_BAD_RESPONSE : AxiosError.ERR_BAD_REQUEST,
    config,
    response.request,
    response,
  )
}
