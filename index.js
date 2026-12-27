/**
 * Host half of the workspace-tree-root bundle.
 *
 * 0.2.0 (DSH 0.4.0-rc.1): the plugin is a UI-only workspace browser. It
 * replaces the workspace browsing region, nests registered subdirectory
 * workspaces by directory path for easier lookup, and adds the directory
 * selection entry ("Add sub-workspace…"). Parent/child workspaces are NOT
 * isolated in any way: this bundle registers no Host listeners and does not
 * read or write workspace data, so there is no Host behavior and no host
 * service dependency.
 */
export function apply() {}
