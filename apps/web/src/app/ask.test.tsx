import { afterEach, describe, expect, it } from 'vitest'
import { act, cleanup, fireEvent, screen, waitFor } from '@testing-library/react'
import { askConfirm, askText } from './ask'
import { plainExcerpt } from './DocsPanel'

afterEach(cleanup)

const ask = async <T,>(open: () => Promise<T>) => {
  let answer!: Promise<T>
  await act(async () => { answer = open() })
  return answer
}
const click = (name: string) => fireEvent.click(screen.getByRole('button', { name }))

describe('ask', () => {
  it('confirms only from the action button; Cancel and Escape decline', async () => {
    const run = (how: () => void) => {
      const answer = ask(() => askConfirm({ title: 'Delete it?', action: 'Delete' }))
      return screen.findByRole('dialog').then(() => { act(how); return answer })
    }
    expect(await run(() => click('Delete'))).toBe(true)
    expect(await run(() => click('Cancel'))).toBe(false)
    expect(await run(() => { fireEvent.keyDown(document, { key: 'Escape' }) })).toBe(false)
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  })

  it('keeps a rejected value on screen, then resolves with the trimmed one', async () => {
    const answer = ask(() => askText({ title: 'URL', action: 'Add', check: v => (v === 'ok' ? null : 'Not allowed') }))
    const input = await screen.findByRole('textbox')
    fireEvent.change(input, { target: { value: 'nope' } })
    click('Add')
    expect(screen.getByRole('alert').textContent).toBe('Not allowed')
    fireEvent.change(input, { target: { value: ' ok ' } })
    act(() => click('Add'))
    expect(await answer).toBe('ok')
  })
})

it('plainExcerpt drops Markdown marks but keeps the words', () => {
  expect(plainExcerpt('## Start\n\nA **bold** `x`\n\n- one\n- two *star* snake_case'))
    .toBe('Start\nA bold x\n• one\n• two *star* snake_case')
})
