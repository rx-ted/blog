# Markdown Rendering Test

这是一份用于回归测试的 Markdown 样例，覆盖博客当前支持的核心语法。

## Text

普通文本 **粗体**、_斜体_、~~删除线~~、`inline code`。

下标/上标：H~2~O，x^2^ + y^2^

## Lists

- Apple
- Banana
  - Cherry

1. First
2. Second

- [x] Done
- [ ] Todo

> 引用内容支持 **加粗** 和 `code`。

## Link & Image

[Example](https://example.com)

![Sample image](https://picsum.photos/seed/qiaomu/800/400)

## Math

Inline: $E=mc^2$

$$
x^2 + y^2 = z^2
$$

## Code

```ts
const formula = 'H~2~O $x$'
console.log(formula)
```

```bash
pnpm install
pnpm dev
```

## Mermaid

```mermaid
flowchart TD
  A[Start] --> B{OK?}
  B -->|Yes| C[Ship]
  B -->|No| D[Fix]
```

## Table

| name   | value    | note |
| ------ | -------- | ---- |
| water  | H~2~O    | sub  |
| energy | $E=mc^2$ | math |
