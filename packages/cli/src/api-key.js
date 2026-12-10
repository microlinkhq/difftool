import { readApiKey } from 'microlink.io/config'

export const resolveApiKey = () =>
  readApiKey() || process.env.MICROLINK_API_KEY || undefined
