// Mantém os lembretes de água em dia com o perfil e a meta.
import { useEffect, useRef } from 'react';
import { Platform } from 'react-native';

import { aguaEsperadaAte, horariosLembrete } from './agua';
import { dataISO } from './dates';
import { agendarLembretesAgua, hhmm, mensagemAgua, notificarWeb } from './lembretes';
import { useAgua, useMetaVigente, useProfile } from './queries';

export function useLembretesAgua() {
  const perfil = useProfile();
  const meta = useMetaVigente();
  const hoje = dataISO();
  const agua = useAgua(hoje);
  const avisados = useRef(new Set<string>());

  const ativo = perfil.data?.lembrete_agua ?? false;
  const acorda = hhmm(perfil.data?.acorda, '07:00');
  const dorme = hhmm(perfil.data?.dorme, '23:00');
  const metaMl = meta.data?.agua_ml ?? 2000;

  // Celular: reagenda quando algo muda
  useEffect(() => {
    if (Platform.OS === 'web' || !perfil.data) return;
    agendarLembretesAgua({ ativo, acorda, dorme, metaMl }).catch(() => {});
  }, [perfil.data, ativo, acorda, dorme, metaMl]);

  // Navegador: confere a cada 30 s se chegou um horário e se a pessoa está atrasada
  const total = agua.data?.total ?? 0;
  useEffect(() => {
    if (Platform.OS !== 'web' || !ativo) return;
    const horarios = horariosLembrete(acorda, dorme, metaMl);
    const verificar = () => {
      const agora = new Date();
      const atual = `${String(agora.getHours()).padStart(2, '0')}:${String(agora.getMinutes()).padStart(2, '0')}`;
      const i = horarios.indexOf(atual);
      const chave = `${dataISO(agora)} ${atual}`;
      if (i < 0 || avisados.current.has(chave)) return;
      avisados.current.add(chave);
      if (total < aguaEsperadaAte(agora, acorda, dorme, metaMl)) notificarWeb(mensagemAgua(i));
    };
    verificar();
    const t = setInterval(verificar, 30_000);
    return () => clearInterval(t);
  }, [ativo, acorda, dorme, metaMl, total]);
}
