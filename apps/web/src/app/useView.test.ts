import { afterEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, renderHook } from '@testing-library/react'
import { api } from '../api/client'
import { noteWrite } from '../api/writes'
import { useView } from './useView'

afterEach(() => { cleanup(); vi.unstubAllGlobals() })

function deferred<T>() {
  let resolve!: (v: T) => void
  let reject!: (e: Error) => void
  const promise = new Promise<T>((res, rej) => { resolve = res; reject = rej })
  return { promise, resolve, reject }
}

function mount(key: string, fetcher: () => Promise<string>) {
  const applied: string[] = []
  const view = renderHook(
    (p: { key: string; fetcher: () => Promise<string> }) => useView(p.key, p.fetcher, d => applied.push(d)),
    { initialProps: { key, fetcher } },
  )
  return { ...view, applied }
}

describe('useView', () => {
  it('shows the last data at once on return, then refreshes it', async () => {
    const first = mount('k', () => Promise.resolve('old'))
    expect(first.result.current.loading).toBe(true)
    await act(async () => {})
    first.unmount()

    const next = deferred<string>()
    const second = mount('k', () => next.promise)
    expect(second.result.current.loading).toBe(false)
    expect(second.applied).toEqual(['old'])
    await act(async () => next.resolve('new'))
    expect(second.applied).toEqual(['old', 'new'])
  })

  it('does not show data from before a write', async () => {
    const first = mount('k', () => Promise.resolve('old'))
    await act(async () => {})
    first.unmount()
    noteWrite()
    const second = mount('k', () => new Promise(() => {}))
    expect(second.result.current.loading).toBe(true)
    expect(second.applied).toEqual([])
  })

  it('reads again when a write overlapped the read', async () => {
    const stale = deferred<string>()
    const fetcher = vi.fn().mockReturnValueOnce(stale.promise).mockResolvedValue('after the edit')
    const { applied } = mount('k', fetcher)
    noteWrite()
    await act(async () => stale.resolve('before the edit'))
    expect(applied).toEqual(['after the edit'])
  })

  it('drops a late response for the previous key', async () => {
    const slow = deferred<string>()
    const { rerender, applied } = mount('a', () => slow.promise)
    rerender({ key: 'b', fetcher: () => Promise.resolve('b') })
    await act(async () => {})
    await act(async () => slow.resolve('a'))
    expect(applied).toEqual(['b'])
  })

  it('keeps content on screen during a reload, and reports a failure', async () => {
    const again = deferred<string>()
    const fetcher = vi.fn().mockResolvedValueOnce('one').mockReturnValueOnce(again.promise)
    const { result } = mount('k', fetcher)
    await act(async () => {})
    noteWrite()
    act(() => { void result.current.reload() })
    expect(result.current.loading).toBe(false)
    await act(async () => again.reject(new Error('500: down')))
    expect(result.current.error?.message).toBe('500: down')
  })
})

describe('request sharing', () => {
  it('sends one request for the same read at the same time, and a new one after a write', async () => {
    const fetchMock = vi.fn(async () => new Response('[]', { status: 200 }))
    vi.stubGlobal('fetch', fetchMock)
    await Promise.all([api.workspaces.list(), api.workspaces.list()])
    expect(fetchMock).toHaveBeenCalledTimes(1)

    const before = api.workspaces.list()
    const write = api.workspaces.create({ name: 'x', slug: 'x' })
    const after = api.workspaces.list()
    await Promise.all([before, write, after])
    expect(fetchMock).toHaveBeenCalledTimes(4)
  })
})
