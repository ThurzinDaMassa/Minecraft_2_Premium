## Plano: TNT, isqueiro, controles, skins persistentes, slabs e melhorias de inventário

### 1. TNT + Isqueiro (novo sistema de explosões)

- **`blocks.ts`**: adicionar `TNT` (bloco) e `FLINT_AND_STEEL` (item). Textura própria com listras vermelhas e o "TNT" branco no topo (igual Minecraft), e isqueiro com cabo de madeira + lâmina de ferro + sílex.
- **`textures.ts`**: novos tiles `TNT_SIDE/TOP/BOTTOM` e `FLINT_AND_STEEL` (sprite 2D pintado proceduralmente).
- **`Game.tsx`**: ao clicar com o isqueiro em um TNT, transforma o bloco em entidade "primed TNT" (3s de fuse).
- **Novo `PrimedTNT.tsx` + lógica de explosão**:
  - Modelo 3D piscando (escala/oscilação), depois explode.
  - Raio 4 blocos, quebra blocos não-bedrock, gera partículas de fogo/fumaça e empurra o jogador (knockback).
  - Som de "fuse" e "boom" via `sounds.ts`.
- Adicionar TNT e isqueiro em `creativeTabs.ts`.

### 2. Slabs (lajes / meio-blocos)

- **`blocks.ts`**: novos blocos `*_SLAB` (Oak, Cobble, Stone, Brick, Sandstone, Quartz, Stone Brick) com flag `slab: 'bottom' | 'top'`.
- **`mesher.ts`**: renderizar slab como caixa meio-altura (já temos lógica similar para escadas).
- **`Game.tsx`**: clicar no topo coloca slab bottom, clicar no fundo coloca slab top. Clicar em slab bottom existente com outro slab vira bloco inteiro.
- Adicionar nas abas de criativo.

### 3. Controles: trocar Ctrl ↔ Shift

- **`Player.tsx`**: `Shift` = agachar (e cancelar voo descendo no criativo); `Ctrl` = correr (sprint).
- **`Game.tsx`**: manter o `beforeunload` para confirmar fechamento da aba mas, no `keydown`, ignorar Ctrl+W para input do jogo (já está, mas garantir que `preventDefault` aconteça apenas se a confirmação não estiver aberta — só remover sprint do Shift).

### 4. Skin persistente (bug atual)

- **`character.ts` / `CustomizePanel.tsx`**: investigar; provavelmente o `loadPlayer` em `persistence.ts` está sobrescrevendo a `appearance`. Garantir que a aparência seja salva no `localStorage` global (não por mundo) e re-aplicada após `loadPlayerForWorld`.
- Salvar via `character.saveAppearance()` toda vez que o editor fecha, e fazer `Player`/`PlayerModel`/multiplayer lerem do store.

### 5. Inventário — boneco 3D, ícones únicos para slabs/escadas, tooltips de nome

- **`Inventory.tsx`**:
  - Adicionar painel à esquerda com um pequeno `<Canvas>` (R3F) mostrando o `PlayerModel` do jogador rotacionando lentamente (ou seguindo o mouse, estilo MC).
  - Adicionar `Tooltip` (radix) no hover de cada slot mostrando o nome do `BLOCK_DEFS[id].name` + contagem.
- **`BlockIcon.tsx`**:
  - Para escadas: desenhar ícone 3D em forma de escada (não cubo).
  - Para slabs: desenhar como meio-bloco.
  - Para TNT: usar tile próprio (não vai precisar de caso especial além do 3D padrão).

### 6. Detalhes técnicos

- Persistir `appearance` em `localStorage` chave `mc2:appearance` (já existe — corrigir ordem de aplicação).
- Som de explosão simples via WebAudio (já temos infra).
- Limite de 1 TNT acesa por chunk processado por frame para evitar travar.

### Arquivos afetados

- `src/game/blocks.ts`, `src/game/textures.ts`, `src/game/mesher.ts`, `src/game/creativeTabs.ts`
- `src/game/Player.tsx`, `src/game/Game.tsx`, `src/game/BlockIcon.tsx`, `src/game/Inventory.tsx`
- `src/game/character.ts`, `src/game/persistence.ts`, `src/game/CustomizePanel.tsx`
- Novo: `src/game/PrimedTNT.tsx`, `src/game/Explosions.ts`

### Fora do escopo (perguntar se quiser depois)

- Receita de crafting para TNT/isqueiro (vou adicionar versão simples no creative; survival fica pra próxima se quiser).
- Sons reais de TNT (uso WebAudio procedural).

Posso seguir?
