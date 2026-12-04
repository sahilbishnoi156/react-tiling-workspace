import type {
  WorkspaceLayoutNode,
  WorkspaceLayoutTemplate,
} from "./types";

export const MAX_WORKSPACE_SPLIT_DEPTH = 4;

export function getPanelIds<Id extends string>(
  tree: WorkspaceLayoutNode<Id> | null | undefined,
): Id[] {
  if (!tree) return [];
  if (tree.type === "panel") return [tree.id];
  return tree.children.flatMap((child) => getPanelIds(child));
}

export function validateLayoutTree<Id extends string>(
  value: unknown,
  knownIds: ReadonlySet<Id>,
): value is WorkspaceLayoutNode<Id> {
  const seen = new Set<Id>();
  function visit(node: unknown, splitDepth: number): boolean {
    if (!node || typeof node !== "object") return false;
    const candidate = node as Record<string, unknown>;
    if (candidate.type === "panel") {
      if (typeof candidate.id !== "string" || !knownIds.has(candidate.id as Id)) return false;
      const id = candidate.id as Id;
      if (seen.has(id)) return false;
      seen.add(id);
      return true;
    }
    if (
      candidate.type !== "split" ||
      (candidate.direction !== "horizontal" && candidate.direction !== "vertical") ||
      !Array.isArray(candidate.children) ||
      candidate.children.length < 2 ||
      splitDepth >= MAX_WORKSPACE_SPLIT_DEPTH
    ) {
      return false;
    }
    if (
      candidate.sizes !== undefined &&
      (!Array.isArray(candidate.sizes) ||
        candidate.sizes.length !== candidate.children.length ||
        candidate.sizes.some((size) => typeof size !== "number" || !Number.isFinite(size) || size <= 0))
    ) {
      return false;
    }
    return candidate.children.every((child) => visit(child, splitDepth + 1));
  }
  return visit(value, 0);
}

export function createHorizontalTree<Id extends string>(
  ids: Id[],
): WorkspaceLayoutNode<Id> | null {
  if (ids.length === 0) return null;
  const children = ids.map((id) => ({ type: "panel" as const, id }));
  return children.length === 1
    ? children[0]
    : { type: "split", direction: "horizontal", children };
}

export function instantiateLayoutTemplate<Id extends string>(
  template: WorkspaceLayoutTemplate,
  ids: Id[],
): WorkspaceLayoutNode<Id> | null {
  if (template.type === "panel") {
    const id = ids[template.index];
    return id === undefined ? null : { type: "panel", id };
  }
  const children = template.children
    .map((child) => instantiateLayoutTemplate(child, ids))
    .filter((child): child is WorkspaceLayoutNode<Id> => child !== null);
  if (children.length === 0) return null;
  if (children.length === 1) return children[0];
  return { type: "split", direction: template.direction, children };
}

export function layoutTemplateSignature(template: WorkspaceLayoutTemplate): string {
  if (template.type === "panel") return "p";
  return `${template.direction === "horizontal" ? "h" : "v"}(${template.children
    .map(layoutTemplateSignature)
    .join(",")})`;
}

export function layoutTreeSignature<Id extends string>(
  tree: WorkspaceLayoutNode<Id>,
): string {
  if (tree.type === "panel") return "p";
  return `${tree.direction === "horizontal" ? "h" : "v"}(${tree.children
    .map(layoutTreeSignature)
    .join(",")})`;
}

export function removePanel<Id extends string>(
  node: WorkspaceLayoutNode<Id>,
  id: Id,
): WorkspaceLayoutNode<Id> | null {
  if (node.type === "panel") return node.id === id ? null : node;
  const children = node.children
    .map((child) => removePanel(child, id))
    .filter((child): child is WorkspaceLayoutNode<Id> => child !== null);
  if (children.length === 0) return null;
  if (children.length === 1) return children[0];
  return { ...node, children, sizes: undefined };
}

export function insertAtPanel<Id extends string>(
  node: WorkspaceLayoutNode<Id>,
  targetId: Id,
  inserted: WorkspaceLayoutNode<Id>,
): WorkspaceLayoutNode<Id> {
  if (node.type === "panel") {
    return node.id === targetId ? inserted : node;
  }
  return {
    ...node,
    children: node.children.map((child) => insertAtPanel(child, targetId, inserted)),
    sizes: undefined,
  };
}

export function insertBesidePanel<Id extends string>(
  node: WorkspaceLayoutNode<Id>,
  targetId: Id,
  sourceId: Id,
  position: "left" | "right" | "top" | "bottom",
): WorkspaceLayoutNode<Id> {
  if (node.type === "panel") {
    if (node.id !== targetId) return node;
    const source: WorkspaceLayoutNode<Id> = { type: "panel", id: sourceId };
    const horizontal = position === "left" || position === "right";
    const children =
      position === "left" || position === "top" ? [source, node] : [node, source];
    return {
      type: "split",
      direction: horizontal ? "horizontal" : "vertical",
      children,
    };
  }
  return {
    ...node,
    children: node.children.map((child) =>
      insertBesidePanel(child, targetId, sourceId, position),
    ),
    sizes: undefined,
  };
}

export function getSplitAtPath<Id extends string>(
  node: WorkspaceLayoutNode<Id>,
  path: number[],
): WorkspaceLayoutNode<Id> | null {
  let current = node;
  for (const index of path) {
    if (current.type !== "split" || !current.children[index]) return null;
    current = current.children[index];
  }
  return current;
}

export function resizeSplitAtPath<Id extends string>(
  node: WorkspaceLayoutNode<Id>,
  path: number[],
  index: number,
  firstSize: number,
  secondSize: number,
): WorkspaceLayoutNode<Id> {
  if (path.length === 0) {
    if (node.type !== "split") return node;
    const sizes = node.children.map((_, childIndex) => node.sizes?.[childIndex] ?? 1);
    if (index < 0 || index + 1 >= sizes.length) return node;
    const pairTotal = sizes[index] + sizes[index + 1];
    const measuredTotal = Math.max(1, firstSize + secondSize);
    sizes[index] = Math.max(0.01, pairTotal * (firstSize / measuredTotal));
    sizes[index + 1] = Math.max(0.01, pairTotal * (secondSize / measuredTotal));
    return { ...node, sizes };
  }
  if (node.type !== "split") return node;
  const [head, ...tail] = path;
  return {
    ...node,
    children: node.children.map((child, childIndex) =>
      childIndex === head
        ? resizeSplitAtPath(child, tail, index, firstSize, secondSize)
        : child,
    ),
  };
}

export function splitDepth<Id extends string>(node: WorkspaceLayoutNode<Id>): number {
  if (node.type === "panel") return 0;
  return 1 + Math.max(...node.children.map(splitDepth));
}
