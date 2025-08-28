import mitt from "mitt"

type Events = {
  "sync:start": number
  "sync:complete": { success: number; failed: number }
  "sync:error": string
  "expense:created": string
  "expense:updated": string
  "expense:deleted": string
}

export const eventBus = mitt<Events>()
