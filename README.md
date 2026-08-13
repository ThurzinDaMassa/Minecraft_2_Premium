# Classic Craft

Crie um jogo web completo chamado "Minecraft 2" — um sandbox de mundo aberto, voxelizado, com estética e mecânicas fiéis ao Minecraft clássico. O jogo deve ser desenvolvido com React (Next.js) + Three.js/React Three Fiber no frontend, e um servidor Node.js com Socket.io para o multiplayer em tempo real. Use texturas pixel art (16x16) embutidas em um atlas, garantindo que nenhuma textura fique ausente (nada de magenta/preto). O código deve ser limpo, modular, sem erros de console e com tratamento de exceções em todas as operações críticas.

==== 1. MUNDO E GERAÇÃO DE TERRENO ====

- Chunks de 16x256x16 blocos, gerados proceduralmente com ruído de Perlin/Simplex.

- Mundo infinito horizontalmente, com carregamento e descarregamento de chunks conforme o jogador se move.

- Altura máxima do mundo: 256 blocos (camada 0 = rocha matriz indestrutível).

- Biomas distintos (planície, deserto, floresta, taiga, pântano, savana, montanha, oceano, tundra nevada), cada um com blocos de superfície, vegetação, cor de água e céu próprios.

- Geração de cavernas, minas abandonadas, dungeons e fortes com loot.

- Nether e The End como dimensões acessíveis por portais.

- Ciclo dia-noite (20 minutos), com fases da lua e brilho variável dos blocos de luz.

- Sistema de clima: chuva, neve, trovoadas com relâmpagos.

==== 2. BLOCOS E ITENS ====

- +100 tipos de blocos com texturas completas (frente, topo, base, laterais quando aplicável).

- Blocos físicos: gravidade para areia, cascalho, concreto em pó.

- Propriedades: dureza, resistência a explosões, opacidade, inflamabilidade, condutividade de redstone, luminosidade.

- Itens: ferramentas (picareta, pá, machado, enxada, espada, arco, flecha, escudo), armaduras (couro, ferro, ouro, diamante, netherita), alimentos, poções, baldes, carrinho, barco, bússola, relógio, mapas, etc.

==== 3. INVENTÁRIO E CRAFTING ====

- Barra de atalhos (9 slots) + inventário completo (27 slots + 4 de armadura + slot secundário).

- Sistema de crafting 3x3 na mesa de trabalho e 2x2 no inventário do jogador.

- Fornalha para fundição (minérios, comida) com timer e combustível.

- Baús com 27 slots, podendo ser duplos ao colocar dois lado a lado.

- Mesas de encantamento com níveis de experiência e estante de livros.

- Bigornas para reparo, renomeação e combinação de encantamentos.

- Poções preparadas em suporte de poções com ingredientes específicos.

==== 4. JOGABILIDADE E SOBREVIVÊNCIA ====

- Vida (20 corações), fome (20 pontos), barra de experiência.

- Dano por queda, afogamento, fogo, lava, cacto, sufocamento, ataques de mobs.

- Regeneração automática de vida apenas com a barra de fome cheia.

- Modo criativo: voo, blocos infinitos, invencibilidade, quebra instantânea.

- Modo espectador: noclip, visão através de blocos.

- Spawn e camas para definir ponto de renascimento.

==== 5. MOBS E ENTIDADES ====

- Hostis: zumbi (queima no sol), esqueleto (arqueiro), creeper (explosivo, carregado com raio), aranha (sobe paredes), enderman (teleporte, não olhar nos olhos), bruxa, slime (de tamanhos variados), ghast (fireball no Nether), blaze, wither skeleton, endermite, shulker.

- Passivos: porco, vaca, galinha, ovelha (tosquia e tintura), coelho, cavalo (domável e montável), burro com baú, aldeões (com profissões e trocas esmeralda), tartaruga, golfinho, peixes.

- Neutros: lobo (domável com osso), iron golem (defende aldeões), abelha, homem-porco zumbi.

- Chefe: Ender Dragon (no End) e Wither (construído com almas).

- IA básica: pathfinding, visão, ataque, fuga, reprodução.

- Spawn de mobs condicionado a níveis de luz e bioma.

==== 6. REDSTONE E MECANISMOS ====

- Pó de redstone (energia até 15 blocos), repetidor, comparador.

- Tochas, blocos de redstone, alavanca, botão, placa de pressão (madeira/pedra/peso), sensor de luz diurna.

- Pistão comum e grudento, ejetor, dispensador, funil, trilho simples/detector/acionador/ejetor.

- Portas, alçapões, cercas, portões automatizáveis.

- Blocos musicais, lâmpadas de redstone.

- Comportamento preciso de ativação, quasi-conectividade (quando adequada).

==== 7. MULTIPLAYER FUNCIONAL ====

- Servidor dedicado Node.js usando Socket.io que gerencia salas.

- Cada servidor é um mundo independente; jogadores podem criar ou entrar em salas com ID/código.

- Sincronização em tempo real de: posição/rotação dos jogadores, quebra e colocação de blocos, entidades (mobs), itens dropados, mudanças de inventário, clima e horário do dia.

- Interpolação e extrapolação de movimento para suavidade.

- Chat textual dentro do jogo.

- Lista de jogadores online (nome, vida, ping).

- Sistema de permissões (criador da sala é admin, pode expulsar).

- Persistência do mundo no servidor (salvamento em arquivo JSON ou banco leve).

- Tratamento de desconexão: remover jogador, não corromper chunks.

==== 8. INTERFACE E CONTROLES ====

- Tela de título com logotipo "Minecraft 2", opções Criar Sala, Entrar em Sala, Singleplayer, Configurações.

- HUD: barra de vida, fome, experiência, barra de atalhos com ícones, indicador de item selecionado.

- Tela de inventário/crafting com arrastar e soltar (drag & drop) e clique direito para dividir pilhas.

- Controles: WASD + mouse para andar/olhar, E para inventário, clique esquerdo quebrar, direito colocar/interagir, shift agachar, espaço pular, 1-9 para hotbar, F5 mudar câmera.

- Som ambiente e efeitos sonoros (passos, blocos, mobs, portais) com Web Audio API.

- Opções de volume, distância de renderização, FOV e sensibilidade.

==== 9. ZERO TEXTURAS BUGADAS E TRATAMENTO DE ERROS ====

- Todas as texturas devem ser carregadas de um atlas pré-embutido (PNG/WebP) contido na pasta public.

- Nenhum placeholder magenta/preto pode aparecer em quaisquer circunstâncias.

- Modelos de blocos/esferas devem UV map perfeitamente, sem costuras visíveis.

- Fallback: se um bloco/entidade não tiver textura no atlas, renderizar uma textura sólida branca com um ícone '?', nunca magenta.

- Gerenciamento de chunks: carregar e descarregar sem travamentos, sem chunks fantasmas ou desaparecimentos bruscos.

- Multiplayer: reconectar automaticamente com backoff exponencial em caso de perda de conexão; manter integridade do estado local.

- Todos os eventos de mouse/teclado devem prevenir ações enquanto UI está aberta (inventário, chat) para evitar comportamentos indesejados.

- O código deve estar livre de erros no console; qualquer exceção deve ser capturada e tratada (try/catch) com mensagens amigáveis no log.

==== 10. OTIMIZAÇÕES E PERFORMANCE ====

- Renderização com instanced mesh para blocos visíveis.

- Occlusion culling entre chunks.

- Níveis de detalhe (LOD) para chunks distantes.

- Limitar entidades por chunk, usar frustum culling.

- Buffer de geometria reutilizável.

Entregue o aplicativo completo, funcional, pronto para deploy no Lovable.ai. Todo o código deve ser bem comentado, com estruturas de pastas organizadas (components, systems, entities, network, assets). O multiplayer deve funcionar sem atrasos perceptíveis e sem desconexões inesperadas. O resultado final deve ser um clone jogável e impressionante do Minecraft, chamado Minecraft 2.

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://minecraft2premium.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/04de8637-24ea-4dc0-8d9a-1013445b711d).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
