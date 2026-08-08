---
name: ts-morph-ast
description: Documenta particularidades, gotchas y buenas prácticas al analizar el AST de TypeScript usando ts-morph.
---

# Skill: ts-morph-ast

## Contexto
Análisis de AST (Abstract Syntax Tree) usando la librería `ts-morph` en entornos TypeScript para buscar patrones vulnerables o específicos.

## Casos documentados

### Caso 1: Identificación de `undefined` como Identifier en lugar de UndefinedKeyword — 2026-08-08

**Síntoma**: Al intentar omitir comparaciones de firmas contra el valor `undefined` usando `kind === SyntaxKind.UndefinedKeyword`, las comparaciones no se omitían y se seguían reportando como hallazgos de timing attack.

**Causa raíz**: En el AST de TypeScript, la palabra clave global `undefined` se parsea como un nodo de tipo `Identifier` cuyo texto es `"undefined"`, en lugar de un token de tipo `UndefinedKeyword`.

**Solución aplicada**:
Modificar la función de verificación para validar tanto `UndefinedKeyword` como `Identifier` que tengan el texto `"undefined"`:
```typescript
const isLiteralOrNull = (node: Node) => {
  const kind = node.getKind();
  if (kind === SyntaxKind.NullKeyword) return true;
  if (kind === SyntaxKind.UndefinedKeyword) return true;
  if (kind === SyntaxKind.Identifier && node.getText() === "undefined") return true;
  // ...
  return false;
};
```

**Condiciones de recurrencia**: Cualquier regla que necesite identificar comparaciones con `undefined` en el código fuente.

**Archivos afectados**: `src/rules/TimingSafeComparisonRule.ts`
