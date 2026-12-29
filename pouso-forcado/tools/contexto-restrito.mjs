// Confere o que os scripts fazem dentro dos eventos "antes" (world.beforeEvents, beforeOnPlayerPlace) (1.64.0).
// Nesses eventos o jogo não deixa mudar nada: chamar setType, spawnItem, runCommand... ou mudar item.amount dá erro na hora, e o
// resto da função não roda. O TypeScript não avisa. Os tipos da API dizem, em cada função e campo, se ela pode ser usada ali
// ("can't be called/edited in restricted-execution mode"): este programa segue cada tratador, entra nas funções do projeto que ele
// chama e acusa o que é proibido. O que vai para system.run, runTimeout, runJob ou .then roda depois, e fica de fora.
// Uso: node tools/contexto-restrito.mjs   (o build roda)
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), "..");
const conf = ts.getParsedCommandLineOfConfigFile(join(RAIZ, "tsconfig.json"), {}, { ...ts.sys, onUnRecoverableConfigFileDiagnostic: (d) => { throw new Error(String(d.messageText)); } });
const prog = ts.createProgram(conf.fileNames, { ...conf.options, noEmit: true }), ck = prog.getTypeChecker();
const nossos = prog.getSourceFiles().filter((f) => !f.isDeclarationFile && f.fileName.includes("/scripts/"));
/** Quem recebe funções que rodam dentro de um evento "antes", sem se chamar beforeEvents. */
const ENTRADAS = new Set(["aoFerir", "beforeOnPlayerPlace"]);
const DEPOIS = new Set(["run", "runTimeout", "runInterval", "runJob", "then", "catch", "finally"]);

const onde = (n) => {
  const f = n.getSourceFile(), { line } = f.getLineAndCharacterOfPosition(n.getStart());
  return `${relative(RAIZ, f.fileName)}:${line + 1}`;
};
const docDe = (d) => {
  const txt = d.getSourceFile().text;
  return (ts.getLeadingCommentRanges(txt, d.getFullStart()) ?? []).map((r) => txt.slice(r.pos, r.end)).join("\n").replace(/\s*\n\s*\*\s*/g, " ");
};
const proibida = (d, verbo) => new RegExp(`can't be ${verbo} in restricted-execution mode`).test(docDe(d));
const daApi = (d) => /node_modules\/@minecraft\//.test(d.getSourceFile().fileName);

const achados = new Map(), vistos = new Map();
/** A função (ou a constante com uma função) que este nome é. */
function corpoDe(expr) {
  let s = ck.getSymbolAtLocation(expr);
  if (s && s.flags & ts.SymbolFlags.Alias) s = ck.getAliasedSymbol(s);
  const d = s?.valueDeclaration;
  if (!d || d.getSourceFile().isDeclarationFile) return undefined;
  if (ts.isFunctionDeclaration(d) || ts.isMethodDeclaration(d)) return d;
  const ini = ts.isVariableDeclaration(d) || ts.isPropertyAssignment(d) ? d.initializer : undefined;
  return ini && (ts.isArrowFunction(ini) || ts.isFunctionExpression(ini)) ? ini : undefined;
}
const ehFn = (n) => ts.isArrowFunction(n) || ts.isFunctionExpression(n);
/** O que esta função faz de proibido, direto ou pelas funções que chama: [lugar, o quê]. */
function analisar(fn, trilha = []) {
  if (vistos.has(fn)) return vistos.get(fn);
  const r = [];
  vistos.set(fn, r); // recursão: a segunda volta não acrescenta nada
  const andar = (n) => {
    if (ts.isFunctionDeclaration(n) && n !== fn) return;
    if (ts.isCallExpression(n) || ts.isNewExpression(n)) {
      const nome = ts.isPropertyAccessExpression(n.expression) ? n.expression.name.text : n.expression.getText();
      const d = ck.getResolvedSignature(n)?.declaration;
      if (d && daApi(d)) {
        if (proibida(d, "called")) r.push([onde(n), `${nome}()`]);
      } else {
        const c = corpoDe(n.expression);
        if (c) for (const [l, q] of analisar(c)) r.push([l, q, onde(n)]);
      }
      andar(n.expression);
      for (const a of n.arguments ?? []) {
        if (DEPOIS.has(nome) && (ehFn(a) || corpoDe(a))) continue;
        if (ehFn(a)) andar(a.body);
        else {
          const c = ts.isIdentifier(a) ? corpoDe(a) : undefined;
          if (c) r.push(...analisar(c).map(([l, q]) => [l, q, onde(a)]));
          andar(a);
        }
      }
      return;
    }
    const alvo = ts.isBinaryExpression(n) && n.operatorToken.kind >= ts.SyntaxKind.FirstAssignment && n.operatorToken.kind <= ts.SyntaxKind.LastAssignment ? n.left
      : (ts.isPrefixUnaryExpression(n) || ts.isPostfixUnaryExpression(n)) && [ts.SyntaxKind.PlusPlusToken, ts.SyntaxKind.MinusMinusToken].includes(n.operator) ? n.operand : undefined;
    if (alvo && ts.isPropertyAccessExpression(alvo)) {
      const s = ck.getSymbolAtLocation(alvo.name);
      for (const d of s?.declarations ?? []) if (daApi(d) && proibida(d, "edited")) r.push([onde(n), `${alvo.name.text} =`]);
    }
    if (ehFn(n)) return; // guardada para depois; quem a chamar é analisado
    ts.forEachChild(n, andar);
  };
  if (fn.body) andar(fn.body);
  return r;
}

let raizes = 0;
const raiz = (fn, nome) => {
  const f = ehFn(fn) || ts.isMethodDeclaration(fn) ? fn : corpoDe(fn);
  if (!f) return achados.set(onde(fn), `${nome}: não sei qual função é "${fn.getText().slice(0, 40)}"`);
  raizes++;
  for (const [l, q, via] of analisar(f)) achados.set(`${l} ${q}`, `${l}: ${q} dentro de ${nome}${via && via !== l ? ` (chamado em ${via})` : ""}`);
};
for (const f of nossos) {
  const andar = (n) => {
    if (ts.isCallExpression(n)) {
      const e = n.expression;
      if (ts.isPropertyAccessExpression(e) && e.name.text === "subscribe" && /\bbeforeEvents\??\.\w+$/.test(e.expression.getText()) && !/\.(startup|shutdown|watchdogTerminate)$/.test(e.expression.getText()))
        raiz(n.arguments[0], e.expression.getText().split(".").slice(-2).join("."));
      else if (ts.isIdentifier(e) && ENTRADAS.has(e.text)) raiz(n.arguments[0], e.text);
    }
    if ((ts.isPropertyAssignment(n) || ts.isMethodDeclaration(n)) && ts.isIdentifier(n.name) && ENTRADAS.has(n.name.text)) raiz(ts.isMethodDeclaration(n) ? n : n.initializer, n.name.text);
    ts.forEachChild(n, andar);
  };
  andar(f);
}
if (raizes < 40) throw new Error(`contexto restrito: só ${raizes} tratadores achados; a busca deve ter quebrado`);
if (achados.size) {
  console.error(`contexto restrito: ${achados.size} uso(s) que o jogo recusa dentro de um evento "antes":\n  ${[...achados.values()].join("\n  ")}`);
  process.exit(1);
}
console.log(`contexto restrito: ${raizes} tratadores de eventos "antes", nenhum muda o mundo na hora`);
