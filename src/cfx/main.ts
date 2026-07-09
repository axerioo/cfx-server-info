import '../styles/global.css'
import './cfx.css'
import { mount } from 'svelte'
import CfxApp from './CfxApp.svelte'

export default mount(CfxApp, { target: document.getElementById('app')! })
