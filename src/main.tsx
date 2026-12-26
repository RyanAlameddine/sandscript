import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App'
import { toolFontCss } from './output/doc-css'
import './styles/tokens.css'

// Tokens are lettered in the printed game's typefaces, which are not among this project's files.
document.head.append(Object.assign(document.createElement('style'), { textContent: toolFontCss() }))
createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>)
