import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Download,
  Pause,
  Play,
  Upload,
} from 'lucide-react';
import { validateEpisode } from '../director/validator';
import { DirectorEpisode, MicroScene } from '../types/studio';

interface DirectorPanelProps {
  episode: DirectorEpisode;
  activeIndex: number;
  isPlayingDirector: boolean;
  onSelectMicroScene: (index: number) => void;
  onTogglePlayDirector: () => void;
  onImportEpisode: (episode: DirectorEpisode) => void;
}

export function DirectorPanel({
  episode,
  activeIndex,
  isPlayingDirector,
  onSelectMicroScene,
  onTogglePlayDirector,
  onImportEpisode,
}: DirectorPanelProps) {
  const [showAudit, setShowAudit] = useState(false);
  const [importError, setImportError] = useState<string | null>(null);

  const report = useMemo(() => validateEpisode(episode), [episode]);
  const ms: MicroScene | undefined = episode.microcenas[activeIndex] ?? episode.microcenas[0];

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(episode, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${episode.id}.json`;
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 4000);
  };

  const handleImportFile = (ev: React.ChangeEvent<HTMLInputElement>) => {
    const file = ev.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as DirectorEpisode;
        if (!parsed || !Array.isArray(parsed.microcenas) || parsed.microcenas.length === 0) {
          setImportError('JSON inválido: precisa ter o array "microcenas".');
          return;
        }
        setImportError(null);
        onImportEpisode(parsed);
      } catch {
        setImportError('Não foi possível ler o arquivo JSON.');
      }
    };
    reader.readAsText(file);
    ev.target.value = '';
  };

  if (!ms) return null;

  return (
    <div className="space-y-2 text-xs">
      {/* Row 1: Episode Header + Controls + Live Validator Status */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={onTogglePlayDirector}
            className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1 font-semibold whitespace-nowrap ${
              isPlayingDirector
                ? 'bg-[#d65b4a] text-white hover:bg-[#c24d3d]'
                : 'bg-[#4ea34b] text-white hover:bg-[#439140]'
            }`}
          >
            {isPlayingDirector ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            <span>{isPlayingDirector ? 'Pausar Diretor' : 'Tocar Episódio'}</span>
          </button>

          <button
            type="button"
            onClick={() => onSelectMicroScene(Math.max(0, activeIndex - 1))}
            aria-label="Microcena anterior"
            className="rounded-lg border border-[#d6be96]/25 bg-[#36251a] p-1 text-[#ead7ba] hover:bg-[#463022]"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
          </button>
          <span className="tabular-nums font-semibold text-[#f9ebd2] whitespace-nowrap">
            Ato {ms.ato} · {activeIndex + 1}/{episode.microcenas.length}
          </span>
          <button
            type="button"
            onClick={() =>
              onSelectMicroScene((activeIndex + 1) % episode.microcenas.length)
            }
            aria-label="Próxima microcena"
            className="rounded-lg border border-[#d6be96]/25 bg-[#36251a] p-1 text-[#ead7ba] hover:bg-[#463022]"
          >
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
          <span className="hidden text-[#c8b08a] md:inline">
            {episode.titulo} ({report.totalDurationSec}s / {episode.duracaoAlvoSeg}s)
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setShowAudit((s) => !s)}
            className={`flex items-center gap-1 rounded-lg border px-2 py-1 font-semibold whitespace-nowrap ${
              report.errors > 0
                ? 'border-[#e05244] bg-[#52231e] text-[#ffd4cf]'
                : report.warnings > 0
                ? 'border-[#e9b644] bg-[#4c3818] text-[#fff0c4]'
                : 'border-[#4ea34b]/60 bg-[#233d21] text-[#d9f5d6]'
            }`}
          >
            {report.errors > 0 || report.warnings > 0 ? (
              <AlertTriangle className="h-3.5 w-3.5" />
            ) : (
              <CheckCircle2 className="h-3.5 w-3.5" />
            )}
            <span>
              {report.errors} erros · {report.warnings} avisos
            </span>
          </button>

          <button
            type="button"
            onClick={handleExportJson}
            className="flex items-center gap-1 rounded-lg border border-[#d6be96]/25 bg-[#3a281c] px-2 py-1 font-medium text-[#f2dfc1] whitespace-nowrap hover:bg-[#4a3324]"
          >
            <Download className="h-3 w-3" />
            <span>JSON</span>
          </button>

          <label className="flex cursor-pointer items-center gap-1 rounded-lg border border-[#d6be96]/25 bg-[#3a281c] px-2 py-1 font-medium text-[#f2dfc1] whitespace-nowrap hover:bg-[#4a3324]">
            <Upload className="h-3 w-3" />
            <span>Importar</span>
            <input type="file" accept="application/json" onChange={handleImportFile} className="hidden" />
          </label>
        </div>
      </div>

      {importError && (
        <div className="rounded-md bg-[#52231e] px-2.5 py-1 text-[11px] text-[#ffd4cf]">
          {importError}
        </div>
      )}

      {/* Row 2: Microscene timeline strip */}
      <div className="flex items-center gap-1 overflow-x-auto pb-0.5">
        {episode.microcenas.map((item, idx) => {
          const active = idx === activeIndex;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectMicroScene(idx)}
              className={`flex shrink-0 items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-medium whitespace-nowrap transition-colors ${
                active
                  ? 'border-[#e9b644] bg-[#4b3525] text-white'
                  : 'border-[#d6be96]/15 bg-[#2f2017] text-[#cfb898] hover:bg-[#3f2c1f]'
              }`}
              title={`Ato ${item.ato}: ${item.titulo} (${item.duracao}s)`}
            >
              <span className="tabular-nums text-[#e9b644]">{idx + 1}.</span>
              <span className="max-w-[110px] truncate">{item.titulo}</span>
              <span className="tabular-nums text-[10px] text-[#b49b79]">{item.duracao}s</span>
            </button>
          );
        })}
      </div>

      {/* Row 3: Active Microscene Director Sheet OR Validation Audit */}
      {showAudit ? (
        <div className="max-h-[110px] space-y-1 overflow-y-auto rounded-lg border border-[#d6be96]/20 bg-[#1d130d] p-2">
          {report.issues.length === 0 ? (
            <div className="text-[11px] text-[#b9e8b3]">
              Todas as regras do Diretor passaram: alvo de câmera, fala sincronizada, objetos ativos, recompensa e duração exata de {episode.duracaoAlvoSeg}s.
            </div>
          ) : (
            report.issues.map((issue, i) => (
              <div
                key={`${issue.rule}-${i}`}
                className={`flex items-start gap-1.5 text-[11px] ${
                  issue.severity === 'error' ? 'text-[#ffb8b0]' : 'text-[#f6d98e]'
                }`}
              >
                <span className="shrink-0 font-semibold uppercase">[{issue.rule}]</span>
                <span>
                  {issue.microSceneId ? `${issue.microSceneId}: ` : ''}
                  {issue.message}
                </span>
              </div>
            ))
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-1.5 rounded-lg border border-[#d6be96]/20 bg-[#1e140e]/90 p-2 md:grid-cols-3">
          <div className="space-y-0.5 text-[11px]">
            <div className="font-semibold text-[#f2d08a]">
              Plano: {ms.plano} · {ms.movimentoCamera}
            </div>
            <div className="text-[#d6be96]">
              Alvo câmera: <span className="text-white">{ms.alvoCamera}</span> ({ms.duracao}s · {ms.corteEntrada})
            </div>
            <div className="text-[#c5ad89]">Recompensa: {ms.recompensa}</div>
          </div>

          <div className="space-y-0.5 text-[11px]">
            <div className="font-semibold text-[#f2d08a]">
              Aria {ms.fala ? `(entra em ${ms.fala.entraEm}s · gatilho: "${ms.fala.palavraGatilho}")` : '(pausa com som/ação)'}
            </div>
            <div className="line-clamp-2 text-[#fff2d6]">
              {ms.fala ? ms.fala.texto : 'Ação visual ou som foley preenchendo o tempo.'}
            </div>
          </div>

          <div className="space-y-0.5 text-[11px]">
            <div className="font-semibold text-[#f2d08a]">Atuação & Objetos</div>
            <div className="line-clamp-2 text-[#d9c3a2]">
              {ms.personagens
                .map((p) => `${p.id}: ${p.acao}${p.olharPara ? ` → ${p.olharPara}` : ''}`)
                .join(' · ')}
            </div>
            {ms.objetos.length > 0 && (
              <div className="text-[#a9d9a4]">
                Objetos: {ms.objetos.map((o) => `${o.id} (${o.estado}${o.som ? ` · ${o.som}` : ''})`).join(', ')}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
