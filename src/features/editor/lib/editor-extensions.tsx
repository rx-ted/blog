'use client'

export {
  formatChineseCopywritingInEditor,
  type ChineseCopywritingScope,
} from '@/features/editor/core/formatting/copywriting'

export {
  TRIGGER_AI_MODAL_EVENT,
  TRIGGER_FILE_UPLOAD_EVENT,
  TRIGGER_IMAGE_GENERATION_EVENT,
  TRIGGER_IMAGE_UPLOAD_EVENT,
  TRIGGER_INPUT_MODAL_EVENT,
} from './editor-events'
export type {
  InputModalDetail,
  TriggerAIModalDetail,
  TriggerImageGenerationDetail,
} from './editor-events'

export { suggestionItems } from '@/features/editor/core/menus/suggestion-items'
export { SlashMenu } from '@/features/editor/core/menus/slash-menu'
export {
  FormattingBubble,
  EditorFooter,
  type DraftSaveStatus,
} from '@/features/editor/core/menus/formatting-bubble'

export {
  createEditorExtensions,
  editorExtensions,
  buildEditorProps,
  type EditorExtensionOptions,
} from '@/features/editor/core/extensions/create-editor-extensions'
