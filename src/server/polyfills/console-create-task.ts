/**
 * Cloudflare Workers (workerd) with `nodejs_compat` can expose
 * `console.createTask` as a throwing "not implemented" stub.
 * React 19 dev builds call it during module initialization, which crashes
 * the Worker before it can serve requests.
 *
 * This polyfill makes `createTask` safe when present but broken.
 */
const consoleObject = globalThis.console as unknown as
  | (Record<string, unknown> & {
      createTask?: (...args: unknown[]) => unknown
    })
  | undefined

if (consoleObject && typeof consoleObject.createTask === 'function') {
  const originalCreateTask = consoleObject.createTask.bind(consoleObject)
  consoleObject.createTask = (...args: unknown[]) => {
    try {
      return originalCreateTask(...args)
    } catch {
      return null
    }
  }
}

export {}
