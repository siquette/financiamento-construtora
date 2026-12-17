# Parcelas da construtora

App de celular para acompanhar o que você paga à construtora e a corretagem. Cada pessoa entra com a própria conta do Google e os dados ficam numa planilha no Drive dela.

É um app separado do da CAIXA: outro endereço, outro ícone e outra planilha. Os dois podem ficar no mesmo celular.

Nos exemplos, troque `SEU-USUARIO` pelo seu usuário do GitHub.

## 1. Colocar no ar (GitHub)

1. Crie um repositório **público** e vazio chamado `financiamento-construtora`.
2. Suba todos os arquivos, com as pastas `fontes` e `icones`. O `index.html` tem que ficar na raiz, fora de qualquer pasta.
3. Vá em **Settings > Pages**, escolha **Deploy from a branch**, depois `main` e `/ (root)`. Clique em **Save**.
4. Espere alguns minutos e abra `https://SEU-USUARIO.github.io/financiamento-construtora/`

O repositório só tem o código. Nunca suba nele sua planilha nem a cópia `.json`.

## 2. Ligar ao Google

### Se você já fez isso no app da CAIXA

Use o **mesmo Client ID**. Não precisa criar projeto nem ativar nada de novo.

1. Em https://console.cloud.google.com, abra **Google Auth Platform > Clients** e clique no client que você já criou.
2. Em **Authorized redirect URIs**, adicione `https://SEU-USUARIO.github.io/financiamento-construtora/` (com a barra no fim) e salve.
3. Cole o mesmo Client ID no `config.js` deste app.

### Se este é o primeiro app

1. Em https://console.cloud.google.com, crie um projeto.
2. Ative a **Google Sheets API** e a **Google Drive API**.
3. Em **Google Auth Platform**, clique em **Get started**, preencha nome e e-mail e escolha **External**.
4. Em **Data Access**, adicione só `https://www.googleapis.com/auth/drive.file`
5. Em **Audience**, clique em **Publish app**. Sem isso, só entra quem você cadastrar e a permissão vence em 7 dias.
6. Em **Clients**, crie um client do tipo **Web application**:
   - **Authorized JavaScript origins**: `https://SEU-USUARIO.github.io` (sem barra no fim)
   - **Authorized redirect URIs**: `https://SEU-USUARIO.github.io/financiamento-construtora/` (com a barra no fim)
7. Copie o **Client ID** e cole no `config.js`. O *client secret* não é usado: não coloque no GitHub.

## 3. Instalar no celular

- **Android**: abra o link no Chrome, toque nos três pontinhos e em **Instalar app** (ou **Adicionar à tela inicial**).
- **iPhone**: abra o link no Safari, toque em **Compartilhar** e em **Adicionar à Tela de Início**.

Abra pelo ícone, importe sua planilha e toque no aviso embaixo do nome para **Entrar com o Google**.

## Como funciona no dia a dia

- Tudo é salvo primeiro no celular. Depois vai para a planilha.
- O Google libera o acesso por 1 hora. Depois disso, um toque em **Sincronizar** resolve.
- Celular novo: instale, toque em **Já uso em outro celular** e entre com a mesma conta.
- Veio INCC novo? Preencha o fator em **Dados do contrato** e a mensal se ajusta sozinha. Se só um boleto veio diferente, toque nele e preencha o valor pago.
- A marca de pago fica presa à parcela, não à linha. Se uma data mudar, a marca acompanha.
- Na planilha do Google, não mexa na primeira linha nem na coluna **Código**. A aba **Resumo** é só para olhar.
- Não coloque CPF, número do contrato nem senha.

## Se der erro

| Aparece | O que fazer |
|---|---|
| `origin_mismatch` | Confira o endereço em Authorized JavaScript origins |
| `redirect_uri_mismatch` | Confira se o endereço deste app está em Authorized redirect URIs, com a barra no fim |
| Falta ligar a API no Google | Ative as duas APIs e espere alguns minutos |
| `access_denied` logo ao entrar | Faltou o Publish app |
| A janela do Google não abre | Toque em Entrar nesta mesma tela |
| "Ainda não foi ligado ao Google" | O Client ID não foi colado, ou o GitHub ainda está publicando |

## Para quem vai mexer no código

- `engine.js`: as contas, iguais às da planilha. Cada parcela tem um código: `e1` entrada, `c1` a `c36` corretagem, `u1` última, `n1` a `n10` anuais, `m1` a `m120` mensais, `x1` a `x5` outras.
- `app.js`, `graficos.js`: telas e gráficos.
- `sistema.css` e `pecas.js`: o sistema visual, igual no app da CAIXA e no da construtora. Medidas, cores e peças (cartão, linha que abre, boleto, filtro, janelas, botão). Mudou um, copie para o outro app.
- `temas.css`: cores e letras dos 4 visuais.
- `importa.js`: lê o `.xlsx`.
- `abas.js`: transforma os dados em abas e as abas em dados. Também junta mudanças de dois aparelhos.
- `sincronia.js`: login e conversa com o Google.
- `sw.js`: faz o app abrir sem internet. **Se mudar qualquer arquivo (menos `config.js`), mude também a `VERSAO` nele.**

Os dois apps dividem o endereço `github.io`, então tudo o que este guarda no celular começa com `construtora-`. O da CAIXA usa `financiamento-`. É isso que impede um de apagar os dados do outro.

As fontes são livres (SIL OFL, textos em `fontes/licencas`). A leitura de `.xlsx` usa SheetJS 0.18.5 (Apache 2.0).
