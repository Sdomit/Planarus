import { afterEach } from 'vitest'
import { clearSnapshots } from './app/useView'

// jsdom reports every page as hidden, which would stop all polling.
Object.defineProperty(document, 'hidden', { value: false, configurable: true })

afterEach(clearSnapshots)
