import { bootstrapApplication } from '@angular/platform-browser';
import { config } from './app-config';
import { BlockEditorDemo } from './block-editor-demo';

bootstrapApplication(BlockEditorDemo, config).catch(console.error);
