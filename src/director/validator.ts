import {
  DirectorEpisode,
  DirectorValidationIssue,
  MicroScene,
  PropKey,
} from '../types/studio';

const TARGET_SYNONYMS: Record<string, string[]> = {
  gift: ['gift', 'presente', 'presente-gigante'],
  cake: ['cake', 'bolo'],
  ball: ['ball', 'bola'],
  train: ['train', 'trem'],
  cart: ['cart', 'carrinho'],
  balloons: ['balloons', 'baloes', 'balões'],
  kite: ['kite', 'pipa'],
  stage: ['stage', 'palco'],
  fountain: ['fountain', 'fonte'],
  iceCream: ['iceCream', 'sorvete', 'barraquinha'],
  boat: ['boat', 'barco'],
  bridge: ['bridge', 'ponte'],
  lago: ['lago', 'pond', 'patinhos'],
  vila: ['vila', 'vila-aberta'],
};

function matchesVisualTarget(alvoCamera: string, alvoVisual: string): boolean {
  const cam = alvoCamera.toLowerCase();
  const vis = alvoVisual.toLowerCase();
  if (cam.includes(vis) || vis.includes(cam)) return true;

  for (const aliases of Object.values(TARGET_SYNONYMS)) {
    const camHit = aliases.some((a) => cam.includes(a));
    const visHit = aliases.some((a) => vis.includes(a));
    if (camHit && visHit) return true;
  }
  return false;
}

function resolvePropFromTarget(target: string): PropKey | null {
  const low = target.toLowerCase();
  if (low.includes('presente') || low.includes('gift')) return 'gift';
  if (low.includes('bolo') || low.includes('cake')) return 'cake';
  if (low.includes('bola') || low.includes('ball')) return 'ball';
  if (low.includes('trem') || low.includes('train')) return 'train';
  if (low.includes('carrinho') || low.includes('cart')) return 'cart';
  if (low.includes('balao') || low.includes('balão') || low.includes('baloes')) return 'balloons';
  if (low.includes('pipa') || low.includes('kite')) return 'kite';
  if (low.includes('palco') || low.includes('stage')) return 'stage';
  if (low.includes('fonte') || low.includes('fountain')) return 'fountain';
  if (low.includes('sorvete')) return 'iceCream';
  return null;
}

export function validateMicroScene(ms: MicroScene): DirectorValidationIssue[] {
  const issues: DirectorValidationIssue[] = [];

  if (!ms.alvoCamera || ms.alvoCamera.trim().length === 0) {
    issues.push({
      severity: 'error',
      microSceneId: ms.id,
      rule: 'alvo-obrigatorio',
      message: 'Microcena sem alvo de câmera declarado.',
    });
  }

  if (ms.duracao > 8) {
    issues.push({
      severity: 'warn',
      microSceneId: ms.id,
      rule: 'duracao-plano',
      message: `Plano dura ${ms.duracao}s (máximo recomendado: 8s sem corte ou nova ação).`,
    });
  }

  if (!ms.recompensa || ms.recompensa.trim().length < 3) {
    issues.push({
      severity: 'warn',
      microSceneId: ms.id,
      rule: 'recompensa-obrigatoria',
      message: 'Declare o que muda ou agrada nesta microcena (recompensa).',
    });
  }

  if (ms.plano === 'detalhe-lugar' && ms.personagens.length === 0) {
    issues.push({
      severity: 'warn',
      microSceneId: ms.id,
      rule: 'detalhe-lugar-vivo',
      message: 'detalhe-lugar não pode ser plano de espera sem personagem agindo.',
    });
  }

  if (ms.movimentoCamera === 'parado-vivo' && ms.personagens.length === 0) {
    issues.push({
      severity: 'error',
      microSceneId: ms.id,
      rule: 'parado-vivo',
      message: 'Câmera parado-vivo exige ao menos um personagem animado em cena.',
    });
  }

  // Check duplicate simultaneous large actions on same character
  const seenChars = new Map<string, number>();
  for (const ch of ms.personagens) {
    if (!ch.acao) {
      issues.push({
        severity: 'error',
        microSceneId: ms.id,
        rule: 'acao-ou-idle',
        message: `Personagem ${ch.id} visível sem ação nem idle declarado.`,
      });
    }
    const prev = seenChars.get(ch.id) ?? 0;
    seenChars.set(ch.id, prev + 1);
    if (prev >= 1) {
      issues.push({
        severity: 'error',
        microSceneId: ms.id,
        rule: 'dupla-acao',
        message: `Duas ações simultâneas no mesmo instante para ${ch.id}.`,
      });
    }
  }

  // Speech-image lock ("toda fala tem um alvo visual")
  if (ms.fala) {
    if (!matchesVisualTarget(ms.alvoCamera, ms.fala.alvoVisual)) {
      issues.push({
        severity: 'error',
        microSceneId: ms.id,
        rule: 'sincronia-fala-camera',
        message: `Fala "${ms.fala.palavraGatilho}" aponta para "${ms.fala.alvoVisual}", mas a câmera mostra "${ms.alvoCamera}".`,
      });
    }

    const neededProp = resolvePropFromTarget(ms.fala.alvoVisual);
    if (neededProp) {
      const propActive = ms.objetos.some((o) => o.id === neededProp);
      if (!propActive) {
        issues.push({
          severity: 'error',
          microSceneId: ms.id,
          rule: 'objeto-ausente',
          message: `Aria cita "${ms.fala.palavraGatilho}", mas o objeto "${neededProp}" não está ativo na microcena.`,
        });
      }
    }

    if (ms.fala.contagemEsperada && ms.fala.contagemEsperada > 1) {
      const visibleCount = ms.objetos.length + ms.personagens.length;
      if (visibleCount < ms.fala.contagemEsperada && !ms.objetos.some((o) => o.id === 'train')) {
        issues.push({
          severity: 'warn',
          microSceneId: ms.id,
          rule: 'contagem-visivel',
          message: `Contagem pede ${ms.fala.contagemEsperada} itens visíveis, mas há apenas ${visibleCount} ativos no quadro.`,
        });
      }
    }

    if (ms.fala.entraEm > 3.0) {
      issues.push({
        severity: 'warn',
        microSceneId: ms.id,
        rule: 'silencio-inicial',
        message: `Fala entra em ${ms.fala.entraEm}s (evite mais de 3s sem fala ou acontecimento novo).`,
      });
    }
  } else {
    const hasFoley = ms.objetos.some((o) => Boolean(o.som));
    if (ms.duracao > 3.5 && !hasFoley && ms.recompensa.length === 0) {
      issues.push({
        severity: 'warn',
        microSceneId: ms.id,
        rule: 'silencio-morto',
        message: 'Pausa sem fala acima de 3,5s sem som foley declarado.',
      });
    }
  }

  return issues;
}

export function validateEpisode(episode: DirectorEpisode): {
  totalDurationSec: number;
  errors: number;
  warnings: number;
  issues: DirectorValidationIssue[];
} {
  const issues: DirectorValidationIssue[] = [];
  let totalDurationSec = 0;

  for (const ms of episode.microcenas) {
    totalDurationSec += ms.duracao;
    issues.push(...validateMicroScene(ms));
  }

  if (Math.abs(totalDurationSec - episode.duracaoAlvoSeg) > 0.5) {
    issues.push({
      severity: 'warn',
      rule: 'duracao-episodio',
      message: `Episódio soma ${totalDurationSec}s (alvo: ${episode.duracaoAlvoSeg}s).`,
    });
  }

  const errors = issues.filter((i) => i.severity === 'error').length;
  const warnings = issues.filter((i) => i.severity === 'warn').length;

  return { totalDurationSec, errors, warnings, issues };
}
