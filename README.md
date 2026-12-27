# Anilha

Aplicativo de treino que lembra cada peso, pergunta como foi cada série e sugere o próximo.
Funciona no celular, sem internet e sem instalar nada de loja.

## Como funciona

- **5 séries por exercício.** As duas primeiras aquecem (60% e 80% da carga), as três últimas valem.
- **Boneco animado em cada exercício.** Mostra o movimento no ritmo certo e pinta de laranja o músculo que trabalha.
- **Mapa do corpo.** Mostra os músculos de cada exercício e, no painel, quantas séries cada um recebeu.
- **Depois de cada série** você toca em Leve demais, Bom, Muito bom ou Pesado demais. O peso da próxima já vem ajustado.
- **No fim do exercício** o aplicativo sugere subir, manter ou descer na próxima vez. Você aceita ou escolhe outro peso.
- **Barra de progresso.** Enche a cada série e etapa, com o mascote andando junto.
- **Ao terminar**, o treino é salvo e abre o painel do dia: peso de cada série, quantidade por exercício e comparação com os anteriores. Depois ele fica no calendário do Histórico.
- **No treino seguinte** aparecem os pesos anteriores, o combinado e a sua nota.
- **Com 8 treinos principais ou 28 dias** o painel vira o fechamento do mês, com um relatório para copiar e pedir o próximo treino a um assistente de IA.

## O treino do mês 1

Dois dias por semana, de 60 a 75 minutos, com o bônus opcional se sobrar gás.

| Treino A: bíceps em foco | Treino B: tríceps em foco | Bônus: corpo e cardio |
| --- | --- | --- |
| Rosca direta | Tríceps na barra | Remada baixa |
| Leg press | Cadeira flexora | Desenvolvimento |
| Tríceps na corda | Rosca alternada sentado | Abdominal na máquina |
| Puxada na frente | Supino na máquina | |
| Rosca martelo | Tríceps francês | |
| Cardio leve | Cardio leve | Cardio mais longo |

Semanas 1 e 2 com 12 repetições, semanas 3 e 4 com 10. Todo exercício tem um substituto para quando a máquina estiver ocupada.

## Colocar no ar com o GitHub Pages

1. No repositório, abra **Settings > Pages**.
2. Em **Source**, escolha **Deploy from a branch**, depois a branch **main** e a pasta **/ (root)**. Salve.
3. Em alguns minutos o endereço aparece no topo da mesma página. Abra no celular.
4. iPhone: no Safari, Compartilhar > Adicionar à Tela de Início. Android: no Chrome, menu > Instalar aplicativo.

No plano gratuito do GitHub, o Pages só funciona em repositório público. Os seus treinos nunca vão para o repositório.

## Firebase (opcional)

Sem ele, os dados ficam só no aparelho. Com ele, há uma cópia na nuvem e dá para usar em mais de um aparelho.
O passo a passo está em [docs/FIREBASE.md](docs/FIREBASE.md) e também dentro do aplicativo, em **Ajustes > Conectar Firebase**.

## Criar o treino do próximo mês

Adicione um novo objeto no fim de `PROGRAMS`, em `js/programs.js`, com um `id` diferente.
O aplicativo oferece a troca na tela inicial e mantém todo o histórico.
Exercício novo em `EXERCISES` precisa também de uma cena em `S`, em `js/figures.js`.

## Para quem for mexer no código

HTML, CSS e JavaScript puros, sem etapa de build.

```bash
python3 -m http.server 8000
```

```bash
node --test 'tests/*.mjs'
```

| Arquivo | O que faz |
| --- | --- |
| `js/programs.js` | Exercícios e programas |
| `js/coach.js` | Regras que sugerem os pesos |
| `js/store.js` | Memória do aparelho |
| `js/sync.js` | Cópia no Firebase |
| `js/report.js`, `js/charts.js` | Painel e relatório |
| `js/figures.js` | Bonecos vetoriais animados |
| `js/bodymap.js` | Mapa dos músculos, de frente e de costas |
| `js/mascot.js` | Mascote |
| `js/app.js` | Telas |

Ao criar um arquivo novo, inclua-o na lista `SHELL` de `sw.js` para ele abrir sem internet.

Fonte Barlow, sob a [SIL Open Font License](fonts/OFL.txt).
