import type { Component } from 'svelte';
import type { EditorKind as CoreEditorKind } from '@gridwise/core';
import type { CellEditorProps } from '../../types';

/** A column's editor: a built-in one, or the app's own Svelte component. */
export type EditorKind = CoreEditorKind<Component<CellEditorProps>>;
