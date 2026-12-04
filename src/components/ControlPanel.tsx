import React, { useMemo, useState } from 'react';
import {
  Brush,
  ChevronDown,
  ChevronRight,
  Crosshair,
  Eraser,
  Eye,
  EyeOff,
  Info,
  Sparkles,
  Sliders,
  Trash2,
  UserCheck,
} from 'lucide-react';
import { NUANCE_PRESETS } from '../data/presets';
import { hasRetouchChannelContent, hasRetouchMaskContent } from '../engine/retouchMask';
import { useEditorStore } from '../store/useEditorStore';
import { AspectPreset, CompositionGuide, ParamKey, RetouchBrushType } from '../types/editor';
import { HelpTooltip } from './HelpTooltip';
import { HistogramPanel } from './HistogramPanel';
import { ParamSlider } from './ParamSlider';

type ProTab = 'tone' | 'color' | 'detail';

const PORTRAIT_TOGGLES: readonly { key: ParamKey; label: string; presetVal: number }[] = [
  { key: 'beardNeutralize', label: '青髭・青み補正', presetVal: 55 },
  { key: 'skinSmooth', label: '肌スムース', presetVal: 45 },
  { key: 'darkCircleLift', label: 'クマ・影軽減', presetVal: 45 },
  { key: 'skinEvenness', label: '赤み・色ムラ', presetVal: 45 },
  { key: 'shineControl', label: 'テカリ軽減', presetVal: 45 },
  { key: 'skinWarmth', label: '血色感', presetVal: 40 },
  { key: 'catchlight', label: '瞳輝き', presetVal: 55 },
  { key: 'teethWhiten', label: '歯・白目', presetVal: 45 },
];

const RETOUCH_BRUSH_MODES: readonly {
  type: RetouchBrushType;
  label: string;
  color: string;
  hint: string;
}[] = [
  {
    type: 'beard',
    label: '青髭補正',
    color: '#FF9F0A',
    hint: '顎・口周りの青髭や剃り跡をなぞると、青みを中和し周囲の肌色へ自然に馴染ませます。',
  },
  {
    type: 'darkCircle',
    label: 'クマ・影',
    color: '#64D2FF',
    hint: '目の下のクマやほうれい線の影をなぞると、肌の質感を保ちながら自然に明るくします。',
  },
  {
    type: 'blemish',
    label: 'シミ・肌荒れ',
    color: '#FF375F',
    hint: 'ニキビ・シミ・毛穴が気になる箇所をなぞると、周囲の健康的な肌へ滑らかにカバーします。',
  },
  {
    type: 'shine',
    label: 'テカリ軽減',
    color: '#FFD60A',
    hint: 'おでこや鼻筋の強いテカリをなぞると、白飛びを抑えてマットな肌質感に整えます。',
  },
  {
    type: 'eraser',
    label: '消しゴム',
    color: '#e5e5ea',
    hint: 'ブラシで塗った部分レタッチをなぞって元に戻します。',
  },
];

export const ControlPanel: React.FC = () => {
  const activePresetId = useEditorStore((s) => s.activePresetId);
  const applyPreset = useEditorStore((s) => s.applyPreset);
  const proExpanded = useEditorStore((s) => s.proExpanded);
  const setProExpanded = useEditorStore((s) => s.setProExpanded);
  const toolMode = useEditorStore((s) => s.toolMode);
  const setToolMode = useEditorStore((s) => s.setToolMode);
  const retouchBrush = useEditorStore((s) => s.retouchBrush);
  const setRetouchBrush = useEditorStore((s) => s.setRetouchBrush);
  const showRetouchOverlay = useEditorStore((s) => s.showRetouchOverlay);
  const setShowRetouchOverlay = useEditorStore((s) => s.setShowRetouchOverlay);
  const retouchMask = useEditorStore((s) => s.retouchMask);
  const retouchMaskVersion = useEditorStore((s) => s.retouchMaskVersion);
  const clearRetouchMask = useEditorStore((s) => s.clearRetouchMask);
  const crop = useEditorStore((s) => s.crop);
  const setCrop = useEditorStore((s) => s.setCrop);
  const resetCrop = useEditorStore((s) => s.resetCrop);
  const image = useEditorStore((s) => s.image);
  const fileName = useEditorStore((s) => s.fileName);
  const exif = useEditorStore((s) => s.exif);
  const showPhotoInfo = useEditorStore((s) => s.showPhotoInfo);
  const setShowPhotoInfo = useEditorStore((s) => s.setShowPhotoInfo);
  const isPickingFocus = useEditorStore((s) => s.isPickingFocus);
  const setPickingFocus = useEditorStore((s) => s.setPickingFocus);
  const showDofOverlay = useEditorStore((s) => s.showDofOverlay);
  const setShowDofOverlay = useEditorStore((s) => s.setShowDofOverlay);
  const setDofPatch = useEditorStore((s) => s.setDofPatch);
  const params = useEditorStore((s) => s.params);
  const setParam = useEditorStore((s) => s.setParam);

  const [proTab, setProTab] = useState<ProTab>('tone');
  const [showAllPortraitSliders, setShowAllPortraitSliders] = useState(false);

  const activePortraitKeys = PORTRAIT_TOGGLES.filter((item) => params[item.key] > 0).map(
    (item) => item.key
  );

  const maskStatus = useMemo(() => {
    void retouchMaskVersion;
    return {
      any: hasRetouchMaskContent(retouchMask),
      beard: hasRetouchChannelContent(retouchMask, 'beard'),
      darkCircle: hasRetouchChannelContent(retouchMask, 'darkCircle'),
      blemish: hasRetouchChannelContent(retouchMask, 'blemish'),
      shine: hasRetouchChannelContent(retouchMask, 'shine'),
    };
  }, [retouchMask, retouchMaskVersion]);

  const activeBrushMeta = RETOUCH_BRUSH_MODES.find((m) => m.type === retouchBrush.type)!;

  const exifSummary = [exif.model, exif.lens, exif.fNumber, exif.exposureTime, exif.iso]
    .filter(Boolean)
    .join(' · ');

  const applyAspectPreset = (aspect: AspectPreset) => {
    if (!image || aspect === 'free') {
      setCrop({ aspectRatio: aspect, x: 0, y: 0, width: 1, height: 1 }, true);
      return;
    }
    const ratioMap: Record<Exclude<AspectPreset, 'free'>, number> = {
      '1:1': 1,
      '4:5': 4 / 5,
      '9:16': 9 / 16,
      '3:2': 3 / 2,
      '16:9': 16 / 9,
    };
    const target = ratioMap[aspect];
    const imgRatio = image.naturalWidth / Math.max(1, image.naturalHeight);
    let w = 1;
    let h = imgRatio / target;
    if (h > 1) {
      h = 1;
      w = target / imgRatio;
    }
    setCrop(
      {
        aspectRatio: aspect,
        width: w,
        height: h,
        x: (1 - w) / 2,
        y: (1 - h) / 2,
      },
      true
    );
  };

  return (
    <aside className="flex h-full w-[336px] shrink-0 flex-col border-l border-white/[0.08] bg-[#1c1c1e]/90 text-zinc-100 backdrop-blur-2xl select-none">
      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3.5">
        {/* 0a. Collapsible Photo Info Section */}
        <section className="rounded-2xl border border-white/[0.06] bg-white/[0.03] p-2.5">
          <div className="flex items-center justify-between gap-2 px-1 py-0.5">
            <button
              type="button"
              onClick={() => setShowPhotoInfo(!showPhotoInfo)}
              className="flex flex-1 items-center gap-1.5 text-left text-xs font-semibold tracking-tight text-zinc-200 transition-colors hover:text-white"
            >
              {showPhotoInfo ? (
                <ChevronDown className="h-3.5 w-3.5 text-zinc-400" />
              ) : (
                <ChevronRight className="h-3.5 w-3.5 text-zinc-400" />
              )}
              <Info className="h-3.5 w-3.5 text-zinc-400" />
              <span>写真情報</span>
            </button>
            <HelpTooltip text="開いている写真のファイル名・解像度・撮影Exif情報（カメラ・絞り・シャッター速度・ISO）を表示します。" />
          </div>

          {showPhotoInfo && (
            <div className="mt-2 space-y-1.5 rounded-xl bg-black/35 px-3 py-2 text-[11px]">
              {image ? (
                <>
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate font-medium text-zinc-100" title={fileName}>
                      {fileName}
                    </span>
                    <span className="shrink-0 font-mono text-[10px] text-zinc-400">
                      {image.naturalWidth} × {image.naturalHeight}
                    </span>
                  </div>
                  {exifSummary && (
                    <div className="truncate font-mono text-[10px] text-zinc-400" title={exifSummary}>
                      {exifSummary}
                    </div>
                  )}
                </>
              ) : (
                <span className="text-zinc-500">写真が読み込まれていません</span>
              )}
            </div>
          )}
        </section>

        {/* 0b. Collapsible Histogram Section */}
        <HistogramPanel />

        {/* Crop Panel when Crop Mode is active */}
        {toolMode === 'crop' && (
          <section className="rounded-2xl border border-[#0A84FF]/35 bg-[#0A84FF]/[0.08] p-3.5 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <h2 className="text-xs font-semibold tracking-tight text-[#64D2FF]">
                  トリミング・構図調整
                </h2>
                <HelpTooltip text="写真の縦横比や傾きを整えます。構図ガイドを参考に切り抜き範囲をドラッグ調整できます。" />
              </div>
              <button
                type="button"
                onClick={resetCrop}
                className="text-[11px] font-medium text-zinc-300 hover:text-white"
              >
                リセット
              </button>
            </div>

            <div>
              <div className="mb-1.5 flex items-center gap-1.5 text-[11px] text-zinc-300">
                <span>アスペクト比</span>
                <HelpTooltip text="SNS投稿や印刷などの用途に合わせた標準の縦横比をワンクリックで適用します。" />
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {(['free', '1:1', '4:5', '9:16', '3:2', '16:9'] as AspectPreset[]).map((ar) => (
                  <button
                    key={ar}
                    type="button"
                    onClick={() => applyAspectPreset(ar)}
                    className={`rounded-lg py-1.5 text-[11px] font-medium transition-all ${crop.aspectRatio === ar
                      ? 'bg-[#0A84FF] text-white shadow'
                      : 'bg-white/[0.07] text-zinc-300 hover:bg-white/[0.12]'
                      }`}
                  >
                    {ar === 'free' ? 'フリー' : ar}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="mb-1 flex items-center justify-between text-[11px] text-zinc-300">
                <div className="flex items-center gap-1.5">
                  <span>傾き補正</span>
                  <HelpTooltip text="水平線や建物の傾きを -45°〜+45° の範囲で微調整します。" />
                </div>
                <span className="font-mono text-zinc-100">{crop.rotation.toFixed(1)}°</span>
              </div>
              <input
                type="range"
                min={-45}
                max={45}
                step={0.5}
                value={crop.rotation}
                onChange={(e) => setCrop({ rotation: parseFloat(e.target.value) })}
                className="nuance-slider h-4 w-full rounded-full bg-white/15"
              />
            </div>

            <div>
              <div className="mb-1.5 flex items-center gap-1.5 text-[11px] text-zinc-300">
                <span>構図ガイド</span>
                <HelpTooltip text="三分割法や黄金比の補助線を重ねて、バランスの良い構図作りを支援します。" />
              </div>
              <div className="grid grid-cols-4 gap-1 rounded-xl bg-black/35 p-1">
                {(
                  [
                    ['thirds', '三分割'],
                    ['diagonal', '対角線'],
                    ['golden', '黄金比'],
                    ['none', 'なし'],
                  ] as [CompositionGuide, string][]
                ).map(([g, label]) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => setCrop({ guide: g })}
                    className={`rounded-lg py-1 text-[10px] font-medium transition-colors ${crop.guide === g
                      ? 'bg-[#3a3a3c] text-white shadow'
                      : 'text-zinc-400 hover:text-zinc-200'
                      }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* 1. Quick Nuance Presets (Section 5.1) */}
        <section className="rounded-2xl border border-white/[0.06] bg-white/[0.03] p-3">
          <div className="mb-2.5 flex items-center justify-between px-0.5">
            <div className="flex items-center gap-1.5">
              <Sparkles className="h-3.5 w-3.5 text-[#0A84FF]" />
              <h2 className="text-xs font-semibold tracking-tight text-white">
                クイックニュアンス
              </h2>
              <HelpTooltip text="撮影シーンに合わせた調和のとれた色味・明るさをワンタップで適用します。適用後も各スライダーで自由に微調整できます。" />
            </div>
            <span className="text-[10px] text-zinc-500">ワンタップ</span>
          </div>

          <div className="grid grid-cols-1 gap-1.5">
            {NUANCE_PRESETS.map((preset) => {
              const active = activePresetId === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => applyPreset(preset.id)}
                  className={`group flex items-center gap-3 rounded-xl border p-2 text-left transition-all ${active
                    ? 'border-[#0A84FF]/70 bg-[#0A84FF]/15 shadow-[inset_0_1px_0_rgba(255,255,255,0.1)]'
                    : 'border-transparent bg-white/[0.035] hover:bg-white/[0.07]'
                    }`}
                >
                  <div
                    className="h-9 w-11 shrink-0 rounded-lg border border-white/15 shadow-inner"
                    style={{ background: preset.swatchGradient }}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`truncate text-xs font-semibold ${active ? 'text-white' : 'text-zinc-100'
                          }`}
                      >
                        {preset.name}
                      </span>
                      <span className="text-[9px] font-medium tracking-wide text-zinc-400">
                        {preset.subtitle}
                      </span>
                    </div>
                    <p className="mt-0.5 truncate text-[10px] text-zinc-400">{preset.scene}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* 2. Basic Sliders (Progressive Disclosure Tier 1) */}
        <section className="rounded-2xl border border-white/[0.06] bg-white/[0.03] p-3">
          <div className="mb-2 flex items-center justify-between px-0.5">
            <div className="flex items-center gap-1.5">
              <Sliders className="h-3.5 w-3.5 text-zinc-300" />
              <h2 className="text-xs font-semibold tracking-tight text-white">基本調整</h2>
              <HelpTooltip text="写真の印象を決める4つの基本項目です。スライダー名またはツマミをダブルクリックすると初期値に戻ります。" />
            </div>
            <span className="text-[10px] text-zinc-500">ダブルクリックで戻す</span>
          </div>
          <div className="space-y-1">
            <ParamSlider paramKey="exposure" beginnerMode showNumericInput={proExpanded} />
            <ParamSlider paramKey="vibrance" beginnerMode showNumericInput={proExpanded} />
            <ParamSlider paramKey="temperature" beginnerMode showNumericInput={proExpanded} />
            <ParamSlider paramKey="clarity" beginnerMode showNumericInput={proExpanded} />
          </div>
        </section>

        {/* 3. Portrait Assist & Local Retouch Brush (Section 5.2 Enhanced) */}
        <section className="rounded-2xl border border-white/[0.06] bg-white/[0.03] p-3 space-y-2.5">
          <div className="flex items-center justify-between px-0.5">
            <div className="flex items-center gap-1.5">
              <UserCheck className="h-3.5 w-3.5 text-[#FF375F]" />
              <h2 className="text-xs font-semibold tracking-tight text-white">ポートレート補正</h2>
              <HelpTooltip text="青髭の青み中和・肌スムース・クマ軽減・赤み補正・テカリ軽減・瞳や歯のクリア補正まで、人物レタッチを自然に仕上げます。" />
            </div>
            {(activePortraitKeys.length > 0 || showAllPortraitSliders) && (
              <button
                type="button"
                onClick={() => setShowAllPortraitSliders(!showAllPortraitSliders)}
                className="text-[10px] font-medium text-zinc-400 transition hover:text-white"
              >
                {showAllPortraitSliders ? '有効のみ表示' : 'すべて調整'}
              </button>
            )}
          </div>

          {/* 8 One-Touch Portrait Toggles */}
          <div className="grid grid-cols-2 gap-1.5">
            {PORTRAIT_TOGGLES.map(({ key, label, presetVal }) => {
              const isOn = params[key] > 0;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setParam(key, isOn ? 0 : presetVal, true)}
                  className={`flex items-center justify-between rounded-xl border px-2.5 py-1.5 text-[11px] font-medium transition-all ${
                    isOn
                      ? 'border-[#FF375F]/55 bg-[#FF375F]/20 text-white shadow-sm'
                      : 'border-white/[0.06] bg-white/[0.04] text-zinc-300 hover:bg-white/[0.09] hover:text-white'
                  }`}
                >
                  <span className="truncate">{label}</span>
                  {isOn && (
                    <span className="ml-1 shrink-0 font-mono text-[10px] text-[#ff8aa0]">
                      {Math.round(params[key])}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Active or All Portrait Sliders */}
          {(activePortraitKeys.length > 0 || showAllPortraitSliders) && (
            <div className="space-y-1 border-t border-white/[0.06] pt-2">
              {(showAllPortraitSliders
                ? PORTRAIT_TOGGLES.map((t) => t.key)
                : activePortraitKeys
              ).map((key) => (
                <ParamSlider key={key} paramKey={key} showNumericInput={proExpanded} />
              ))}
            </div>
          )}

          {/* Local Portrait Retouch Brush Sub-Panel */}
          <div
            className={`rounded-xl border p-2.5 space-y-2.5 transition-colors ${
              toolMode === 'retouch'
                ? 'border-[#FF375F]/50 bg-[#FF375F]/[0.08]'
                : 'border-white/[0.06] bg-black/25'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <Brush className="h-3.5 w-3.5 text-[#FF9F0A]" />
                <span className="text-[11px] font-semibold text-zinc-100">部分レタッチブラシ</span>
                <HelpTooltip text="青髭・クマ・シミ・テカリなど、気になる箇所を写真上で直接なぞって狙い撃ち補正します。何度でも重ね塗りや消しゴム調整ができます（ショートカット: B）。" />
              </div>
              <button
                type="button"
                disabled={!image}
                onClick={() => setToolMode(toolMode === 'retouch' ? 'select' : 'retouch')}
                className={`rounded-full px-2.5 py-1 text-[10px] font-semibold transition-all disabled:opacity-40 ${
                  toolMode === 'retouch'
                    ? 'bg-[#FF375F] text-white shadow'
                    : 'bg-white/[0.09] text-zinc-200 hover:bg-white/[0.16]'
                }`}
              >
                {toolMode === 'retouch' ? 'ブラシ中 (終了)' : 'ブラシで塗る'}
              </button>
            </div>

            {/* Brush Mode Selector */}
            <div className="grid grid-cols-3 gap-1">
              {RETOUCH_BRUSH_MODES.map((m) => {
                const selected = retouchBrush.type === m.type;
                const hasPaint =
                  m.type !== 'eraser' && maskStatus[m.type];
                return (
                  <button
                    key={m.type}
                    type="button"
                    onClick={() => {
                      setRetouchBrush({ type: m.type });
                      if (image && toolMode !== 'retouch') setToolMode('retouch');
                    }}
                    className={`flex items-center justify-center gap-1 rounded-lg border px-1.5 py-1.5 text-[10px] font-medium transition-all ${
                      selected
                        ? 'border-white/30 bg-white/[0.14] text-white shadow-sm'
                        : 'border-transparent bg-white/[0.04] text-zinc-300 hover:bg-white/[0.09] hover:text-white'
                    }`}
                  >
                    {m.type === 'eraser' ? (
                      <Eraser className="h-3 w-3 shrink-0 text-zinc-300" />
                    ) : (
                      <span
                        className="h-2 w-2 shrink-0 rounded-full"
                        style={{
                          backgroundColor: m.color,
                          opacity: hasPaint || selected ? 1 : 0.45,
                        }}
                      />
                    )}
                    <span className="truncate">{m.label}</span>
                  </button>
                );
              })}
            </div>

            <p className="text-[10px] leading-relaxed text-zinc-400">{activeBrushMeta.hint}</p>

            {/* Brush Size / Softness / Strength */}
            <div className="space-y-2 pt-0.5">
              <div>
                <div className="mb-1 flex items-center justify-between text-[10px] text-zinc-300">
                  <span>ブラシサイズ</span>
                  <span className="font-mono text-zinc-100">{retouchBrush.size}</span>
                </div>
                <input
                  type="range"
                  min={8}
                  max={140}
                  step={1}
                  value={retouchBrush.size}
                  onChange={(e) => setRetouchBrush({ size: parseInt(e.target.value, 10) })}
                  className="nuance-slider h-3.5 w-full rounded-full bg-white/15"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <div className="mb-1 flex items-center justify-between text-[10px] text-zinc-300">
                    <span>ぼかし</span>
                    <span className="font-mono text-zinc-100">{retouchBrush.softness}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={1}
                    value={retouchBrush.softness}
                    onChange={(e) => setRetouchBrush({ softness: parseInt(e.target.value, 10) })}
                    className="nuance-slider h-3.5 w-full rounded-full bg-white/15"
                  />
                </div>
                <div>
                  <div className="mb-1 flex items-center justify-between text-[10px] text-zinc-300">
                    <span>強さ</span>
                    <span className="font-mono text-zinc-100">{retouchBrush.strength}%</span>
                  </div>
                  <input
                    type="range"
                    min={10}
                    max={100}
                    step={1}
                    value={retouchBrush.strength}
                    onChange={(e) => setRetouchBrush({ strength: parseInt(e.target.value, 10) })}
                    className="nuance-slider h-3.5 w-full rounded-full bg-white/15"
                  />
                </div>
              </div>
            </div>

            {/* Mask Visualization & Clear Actions */}
            <div className="flex items-center justify-between gap-1.5 border-t border-white/[0.06] pt-2">
              <button
                type="button"
                disabled={!maskStatus.any}
                onClick={() => setShowRetouchOverlay(!showRetouchOverlay)}
                className={`flex items-center gap-1 rounded-lg px-2 py-1 text-[10px] font-medium transition disabled:opacity-35 ${
                  showRetouchOverlay
                    ? 'bg-[#0A84FF]/25 text-[#64D2FF]'
                    : 'bg-white/[0.05] text-zinc-300 hover:bg-white/[0.1] hover:text-white'
                }`}
              >
                {showRetouchOverlay ? (
                  <Eye className="h-3 w-3" />
                ) : (
                  <EyeOff className="h-3 w-3" />
                )}
                <span>塗った範囲を表示</span>
              </button>

              {maskStatus.any && (
                <div className="flex items-center gap-1">
                  {retouchBrush.type !== 'eraser' && maskStatus[retouchBrush.type] && (
                    <button
                      type="button"
                      onClick={() => clearRetouchMask(retouchBrush.type as Exclude<RetouchBrushType, 'eraser'>)}
                      className="rounded-lg bg-white/[0.05] px-2 py-1 text-[10px] font-medium text-zinc-300 transition hover:bg-white/[0.12] hover:text-white"
                    >
                      この項目を消去
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => clearRetouchMask()}
                    title="すべての部分ブラシ補正を消去"
                    className="flex items-center gap-1 rounded-lg bg-white/[0.05] px-2 py-1 text-[10px] font-medium text-zinc-400 transition hover:bg-[#FF375F]/20 hover:text-[#ff8aa0]"
                  >
                    <Trash2 className="h-3 w-3" />
                    <span>全消去</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* 4. Professional Detail Toggle (Progressive Disclosure Tier 2) */}
        <section className="rounded-2xl border border-white/[0.06] bg-white/[0.03] p-2.5">
          <div className="flex items-center justify-between px-1 py-1">
            <button
              type="button"
              onClick={() => setProExpanded(!proExpanded)}
              className="flex flex-1 items-center gap-1.5 text-left text-xs font-semibold text-zinc-200 transition-colors hover:text-white"
            >
              {proExpanded ? (
                <ChevronDown className="h-4 w-4 text-zinc-400" />
              ) : (
                <ChevronRight className="h-4 w-4 text-zinc-400" />
              )}
              <span>プロフェッショナル詳細</span>
            </button>
            <HelpTooltip text="ハイライト・シャドウの個別制御やケルビン数値入力、フィルム粒子など詳細なパラメータを展開します。" />
          </div>

          {proExpanded && (
            <div className="mt-2.5 space-y-3 px-0.5">
              {/* Apple-style Segmented Control */}
              <div className="grid grid-cols-3 rounded-xl bg-black/40 p-1">
                {(
                  [
                    ['tone', '階調'],
                    ['color', 'カラー'],
                    ['detail', 'ディテール'],
                  ] as [ProTab, string][]
                ).map(([tab, label]) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setProTab(tab)}
                    className={`rounded-lg py-1.5 text-[11px] font-medium transition-all ${proTab === tab
                      ? 'bg-[#3a3a3c] text-white shadow-[0_1px_3px_rgba(0,0,0,0.4)]'
                      : 'text-zinc-400 hover:text-zinc-200'
                      }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              {proTab === 'tone' && (
                <div className="space-y-1">
                  <ParamSlider paramKey="highlights" showNumericInput />
                  <ParamSlider paramKey="shadows" showNumericInput />
                  <ParamSlider paramKey="contrast" showNumericInput />
                  <ParamSlider paramKey="whites" showNumericInput />
                  <ParamSlider paramKey="blacks" showNumericInput />
                </div>
              )}

              {proTab === 'color' && (
                <div className="space-y-1">
                  <ParamSlider paramKey="temperature" showNumericInput />
                  <ParamSlider paramKey="tint" showNumericInput />
                  <ParamSlider paramKey="vibrance" showNumericInput />
                  <ParamSlider paramKey="shadowTint" showNumericInput />
                </div>
              )}

              {proTab === 'detail' && (
                <div className="space-y-1">
                  <ParamSlider paramKey="clarity" showNumericInput />
                  <ParamSlider paramKey="grain" showNumericInput />
                  <div className="my-1.5 border-t border-white/[0.06] pt-1.5">
                    <ParamSlider paramKey="dofBlur" showNumericInput />
                    {params.dofBlur > 0 && (
                      <div className="mt-1.5 space-y-1.5">
                        <div className="grid grid-cols-2 gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              if (!showDofOverlay) setShowDofOverlay(true);
                              setPickingFocus(!isPickingFocus);
                            }}
                            className={`flex items-center justify-center gap-1 rounded-xl border px-2 py-2 text-[11px] font-medium transition-all ${
                              isPickingFocus
                                ? 'border-[#0A84FF] bg-[#0A84FF]/20 text-white shadow-sm'
                                : 'border-white/[0.08] bg-white/[0.04] text-zinc-200 hover:bg-white/[0.09]'
                            }`}
                          >
                            <Crosshair className="h-3.5 w-3.5 shrink-0 text-[#0A84FF]" />
                            <span className="truncate">
                              {isPickingFocus ? 'ピント指定中' : 'ピント指定'}
                            </span>
                          </button>

                          <button
                            type="button"
                            onClick={() => setShowDofOverlay(!showDofOverlay)}
                            className={`flex items-center justify-center gap-1 rounded-xl border px-2 py-2 text-[11px] font-medium transition-all ${
                              showDofOverlay
                                ? 'border-white/[0.12] bg-white/[0.08] text-zinc-100 hover:bg-white/[0.12]'
                                : 'border-white/[0.06] bg-white/[0.02] text-zinc-400 hover:bg-white/[0.07] hover:text-zinc-200'
                            }`}
                          >
                            {showDofOverlay ? (
                              <Eye className="h-3.5 w-3.5 shrink-0 text-zinc-300" />
                            ) : (
                              <EyeOff className="h-3.5 w-3.5 shrink-0 text-zinc-500" />
                            )}
                            <span className="truncate">
                              {showDofOverlay ? 'ガイド表示' : 'ガイド非表示'}
                            </span>
                          </button>
                        </div>

                        <div className="flex items-center justify-between px-1 pt-0.5 text-[10px] text-zinc-400">
                          <span>写真上の楕円ハンドルで範囲・傾きを調整</span>
                          <button
                            type="button"
                            onClick={() =>
                              setDofPatch(
                                {
                                  dofFocusX: 50,
                                  dofFocusY: 50,
                                  dofRadiusX: 26,
                                  dofRadiusY: 26,
                                  dofAngle: 0,
                                  dofFeather: 22,
                                },
                                true
                              )
                            }
                            className="shrink-0 font-medium text-zinc-300 hover:text-white"
                          >
                            形を戻す
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}
        </section>
      </div>
    </aside>
  );
};
