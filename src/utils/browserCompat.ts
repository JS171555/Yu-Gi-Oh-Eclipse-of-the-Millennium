/**
 * Complementos mínimos para Safari/iOS mais antigos (anteriores ao 15.4), que não têm
 * `structuredClone` nem `Array.prototype.at`. Sem eles, a tela do duelo quebra ao calcular jogadas.
 * Só preenche o que falta; navegadores atuais não são afetados.
 */
export function installBrowserCompat(target: typeof globalThis = globalThis): void {
  if (typeof target.structuredClone !== 'function') {
    // O estado do jogo é JSON puro (vem do servidor como JSON), então a cópia por JSON é equivalente.
    (target as { structuredClone: <T>(value: T) => T }).structuredClone = <T>(value: T): T => (value === undefined ? value : JSON.parse(JSON.stringify(value)) as T);
  }
  if (typeof Array.prototype.at !== 'function') {
    Object.defineProperty(Array.prototype, 'at', {
      configurable: true,
      writable: true,
      value: function at<T>(this: T[], index: number): T | undefined {
        const n = Math.trunc(index) || 0;
        const i = n < 0 ? this.length + n : n;
        return i >= 0 && i < this.length ? this[i] : undefined;
      },
    });
  }
}

installBrowserCompat();
