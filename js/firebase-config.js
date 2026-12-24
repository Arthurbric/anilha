// OPCIONAL. Deixe null para usar só a memória do aparelho.
//
// Jeito mais fácil: no aplicativo, abra Ajustes > Conectar Firebase e cole a configuração lá.
// Se preferir que todos os seus aparelhos já venham conectados, cole aqui, por exemplo:
//
// export const firebaseConfig = {
//   apiKey: '...',
//   authDomain: '...',
//   projectId: '...',
//   appId: '...',
// };
//
// Esses valores identificam o projeto, não são senha. Quem protege os dados são as regras
// em firestore.rules, por isso publique as regras antes de usar.
export const firebaseConfig = null;
