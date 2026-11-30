import { NO_INDEX } from '~~/scripts/discovery.mjs'

export function usePrivatePageSeo(title: string, description: string): void {
  useSeoMeta({ title: `${title} · CasePacket`, description, robots: NO_INDEX })
}
