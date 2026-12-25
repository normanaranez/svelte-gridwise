import { mount } from 'svelte';
import '@gridwise/svelte/styles.css';
import App from './App.svelte';

mount(App, { target: document.getElementById('app')! });
