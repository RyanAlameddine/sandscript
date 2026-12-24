/** Pagination. Every block knows its height in points, so pages can be filled without measuring anything on screen. */
import type { PageSize } from '@shared/types'
import type { ReactNode } from 'react'

export const PAPER: Record<PageSize, { w: number; h: number; css: string; width: string; height: string }> = {
  A4: { w: 595.28, h: 841.89, css: '210mm 297mm', width: '210mm', height: '297mm' },
  Letter: { w: 612, h: 792, css: '8.5in 11in', width: '8.5in', height: '11in' }
}

export interface Block {
  key: string
  h: number
  /** Gaps that may grow when the page has room to spare. */
  stretch?: number
  render: (extra: number) => ReactNode
  /** Cuts off a first part no taller than `room`, or null when no sensible part fits. */
  split?: (room: number) => [Block, Block] | null
  /** Mentions "Each night*", which the footer explains. */
  starred?: boolean
  /** Starts a new page, unless the page is still empty. */
  breakBefore?: boolean
}
export interface FlowPage { blocks: Block[]; left: number }

/** Fills pages in order. `room(i)` is the usable height of page i. */
export const flow = (blocks: Block[], room: (page: number) => number, gap: number): FlowPage[] => {
  const pages: FlowPage[] = [{ blocks: [], left: room(0) }]
  const queue = [...blocks]
  const next = (): void => { pages.push({ blocks: [], left: room(pages.length) }) }
  while (queue.length) {
    const block = queue.shift()!
    let page = pages[pages.length - 1]
    if (block.breakBefore && page.blocks.length) { next(); page = pages[pages.length - 1] }
    const before = page.blocks.length ? gap : 0
    if (before + block.h <= page.left) {
      page.blocks.push(block)
      page.left -= before + block.h
      continue
    }
    const parts = block.split?.(page.left - before)
    if (parts) {
      page.blocks.push(parts[0])
      page.left -= before + parts[0].h
      queue.unshift(parts[1])
      next()
    } else if (page.blocks.length) {
      queue.unshift({ ...block, breakBefore: false })
      next()
    } else {
      // Taller than a page and indivisible. Callers shrink the type so that this doesn't happen.
      page.blocks.push(block)
      page.left -= block.h
    }
  }
  return pages
}

export const overflows = (pages: FlowPage[]): boolean => pages.some((p) => p.left < 0)
