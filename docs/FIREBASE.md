# Conectar o Firebase

Leva uns 10 minutos, melhor no computador. O plano gratuito (Spark) basta para uso pessoal e não pede cartão.
Os nomes dos menus podem mudar um pouco com o tempo.

1. **Criar o projeto.** Abra <https://console.firebase.google.com/> e crie um projeto chamado `anilha`. Pode desligar o Google Analytics.
2. **Ligar o login.** Abra **Authentication**, toque em começar e ative **E-mail/senha** nos métodos de login.
3. **Criar o banco.** Abra **Firestore Database** e crie o banco em **modo de produção**, na região mais perto de você (São Paulo é `southamerica-east1`).
4. **Publicar as regras.** Na aba **Regras** do Firestore, apague tudo, cole o conteúdo de [`firestore.rules`](../firestore.rules) e publique.
5. **Pegar a configuração.** Em **Configurações do projeto > Seus aplicativos**, escolha o ícone Web `</>`, registre com o nome `anilha` e copie o bloco `firebaseConfig`.
6. **Conectar.** No aplicativo, abra **Ajustes > Conectar Firebase**, cole o bloco e toque em **Conectar**. Depois crie sua conta com e-mail e senha.

Em outro aparelho, repita só o passo 6 e toque em **Entrar**. Se preferir não colar em cada um, coloque o bloco em `js/firebase-config.js`.

## É seguro deixar essa configuração no código?

Sim. Ela identifica o projeto, não é uma senha. O que protege seus treinos são as regras do passo 4: cada conta só lê e grava os próprios dados.

Depois de criar a sua conta, você pode impedir contas novas em **Authentication > Configurações > Ações do usuário**.
