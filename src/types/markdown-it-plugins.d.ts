declare module 'markdown-it-footnote' {
  import type MarkdownIt from 'markdown-it';
  const footnotePlugin: MarkdownIt.PluginSimple;
  export default footnotePlugin;
}

declare module 'markdown-it-task-lists' {
  import type MarkdownIt from 'markdown-it';
  interface TaskListsOptions {
    enabled?: boolean;
    label?: boolean;
    labelAfter?: boolean;
  }
  const taskListsPlugin: MarkdownIt.PluginWithOptions<TaskListsOptions>;
  export default taskListsPlugin;
}
