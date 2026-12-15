// Pure-ES5 Modal Components for the DSH Tavern Plugin (1:1 parity with standalone app modals)

export const PLUGIN_MODALS_JS = `
    var WAGON_META = {
      overview: {
        label: '全列编队',
        shortLabel: '全列',
        subtitle: '三驾灰轮武装大篷车 · 半俯视营地绘卷',
        lore: '前驱铁匠锻车开路、中段医疗篷车护伤、殿后主帅重装甲厢压阵，篝火三脚铁釜居中守夜。',
        plate: 'caravan/convoy.jpg'
      },
      forge: {
        label: '铁匠炉车',
        shortLabel: '铁炉',
        subtitle: '行军随车锻炉 · 铁砧与鼓风风箱',
        lore: '红泥砖炉昼夜留存余烬，行军间歇即可捶打车轴箍铁、修补战损甲片。',
        plate: 'caravan/forge.jpg'
      },
      infirmary: {
        label: '医疗篷车',
        shortLabel: '医疗',
        subtitle: '药草悬架篷车 · 缝合与熏香静养室',
        lore: '帆布穹顶下悬满干燥药草束与黄铜药瓶，为重伤及精神崩溃的同行者保留一线喘息之地。',
        plate: 'caravan/infirmary.jpg'
      },
      command: {
        label: '主帅厢车',
        shortLabel: '主帅',
        subtitle: '灰轮行会重装甲指挥厢 · 战图与金库',
        lore: '包铜橡木厚板与铁栅窄窗抵御荒野箭矢，车顶行会徽旗标明灰轮车队的行商主权。',
        plate: 'caravan/command.jpg'
      }
    };

    var WAGON_PINS = [
      { id: 'forge', label: '铁炉', x: '22%', y: '56%' },
      { id: 'infirmary', label: '医疗', x: '48%', y: '43%' },
      { id: 'command', label: '主帅', x: '76%', y: '54%' }
    ];

    function resolveDioramaMood(lightingMood, hour) {
      if (lightingMood && lightingMood !== 'auto') return lightingMood;
      var hr = Number(hour == null ? 20 : hour);
      if (hr >= 8 && hr < 17) return 'day';
      if ((hr >= 5 && hr < 8) || (hr >= 17 && hr < 20)) return 'dusk';
      return 'campfire';
    }

    function getDioramaMoodStyle(mood, focus) {
      if (mood === 'day') {
        return {
          filter: 'brightness(1.16) contrast(1.04) saturate(1.05)',
          tint: 'rgba(26, 28, 34, 0.04)',
          glow: 'radial-gradient(circle at 58% 72%, rgba(255, 224, 168, 0.16) 0%, transparent 48%)'
        };
      }
      if (mood === 'dusk') {
        return {
          filter: 'brightness(1.08) contrast(1.06) saturate(1.08) sepia(0.06)',
          tint: 'rgba(54, 28, 34, 0.12)',
          glow: focus === 'forge'
            ? 'radial-gradient(circle at 38% 64%, rgba(242, 132, 54, 0.24) 0%, transparent 52%)'
            : 'radial-gradient(circle at 56% 74%, rgba(236, 152, 74, 0.22) 0%, transparent 52%)'
        };
      }
      return {
        filter: 'brightness(1.05) contrast(1.08) saturate(1.06)',
        tint: 'rgba(8, 10, 20, 0.15)',
        glow: focus === 'forge'
          ? 'radial-gradient(circle at 38% 62%, rgba(245, 138, 52, 0.30) 0%, transparent 55%)'
          : focus === 'infirmary'
          ? 'radial-gradient(circle at 52% 58%, rgba(226, 178, 96, 0.22) 0%, transparent 52%)'
          : focus === 'command'
          ? 'radial-gradient(circle at 60% 56%, rgba(232, 176, 86, 0.24) 0%, transparent 52%)'
          : 'radial-gradient(circle at 59% 76%, rgba(244, 146, 58, 0.28) 0%, transparent 46%)'
      };
    }

    function CaravanCompactCard(props) {
      var ui = props.ui;
      var car = props.caravan;
      var hull = Number(car.hull || 0);
      var maxHull = Math.max(1, Number(car.maxHull || 100));
      var hullPct = Math.max(0, Math.min(100, Math.round((hull / maxHull) * 100)));
      var hullColor = hullPct <= 35 ? '#cf6863' : hullPct <= 65 ? '#c89b54' : '#7db388';
      var resolvedMood = resolveDioramaMood('auto', props.hour);
      var moodStyle = getDioramaMoodStyle(resolvedMood, 'overview');

      var hostRef = useRef(null);
      var targetRef = useRef({ x: 0, y: 0 });
      var rafRef = useRef(null);
      var stRed = useState(false);
      var reducedMotion = stRed[0], setReducedMotion = stRed[1];

      useEffect(function () {
        setReducedMotion(Boolean(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches));
        return function () {
          if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
        };
      }, []);

      function scheduleParallax(nx, ny) {
        targetRef.current.x = nx;
        targetRef.current.y = ny;
        if (rafRef.current === null) {
          rafRef.current = requestAnimationFrame(function () {
            rafRef.current = null;
            if (hostRef.current) {
              hostRef.current.style.setProperty('--px', targetRef.current.x.toFixed(3));
              hostRef.current.style.setProperty('--py', targetRef.current.y.toFixed(3));
            }
          });
        }
      }

      var lvls = { forge: car.forgeLevel || 1, infirmary: car.infirmaryLevel || 1, command: car.wagonsLevel || 1 };

      return h('div', { className: 'ac-diorama-wrap' },
        BrassCornerFiligree('brass'),
        h('div', { className: 'ac-row', style: { padding: '8px 11px', borderBottom: '1px solid #342c3b', background: '#201b29' } },
          h('div', { style: { minWidth: 0 } },
            h('div', { style: { fontSize: 11.5, fontWeight: 700, color: '#f4ecda', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' } }, '2.5D 车队绘卷 · ' + (props.nodeName || '驻扎营地')),
            h('div', { className: 'ac-mono', style: { fontSize: 10, color: hullColor, marginTop: 2 } }, '总耐久 ' + hull + '/' + maxHull + ' (' + hullPct + '%)')
          ),
          props.onExpand
            ? h('button', {
                type: 'button',
                className: 'ac-btn ac-btn-gold',
                style: { padding: '4px 8px', fontSize: 11 },
                onClick: function () { props.onExpand('overview'); }
              }, '全屏检视 ⤢')
            : null
        ),
        h('div', {
          ref: hostRef,
          className: 'ac-diorama',
          style: { '--px': '0', '--py': '0' },
          onMouseMove: function (e) {
            if (reducedMotion) return;
            var rect = e.currentTarget.getBoundingClientRect();
            var nx = ((e.clientX - rect.left) / Math.max(1, rect.width) - 0.5) * 2;
            var ny = ((e.clientY - rect.top) / Math.max(1, rect.height) - 0.5) * 2;
            scheduleParallax(nx, ny);
          },
          onMouseLeave: function () { scheduleParallax(0, 0); }
        },
          props.nodeBackdropFile
            ? h('img', {
                src: ui.assetUrl(props.nodeBackdropFile),
                alt: '',
                'aria-hidden': 'true',
                style: {
                  position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', opacity: 0.22,
                  pointerEvents: 'none',
                  transform: 'scale(1.08) translate3d(calc(var(--px) * -3px), calc(var(--py) * -2px), 0)',
                  transition: 'transform 160ms ease-out'
                }
              })
            : null,
          h('img', {
            src: ui.assetUrl('caravan/convoy.jpg'),
            alt: '灰轮行会三驾大篷车',
            style: {
              position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover',
              filter: moodStyle.filter,
              transform: 'perspective(900px) rotateX(calc(var(--py) * -1.4deg)) rotateY(calc(var(--px) * 1.8deg)) scale(1.055) translate3d(calc(var(--px) * 4px), calc(var(--py) * 3px), 0)',
              transition: 'transform 160ms ease-out, filter 400ms ease',
              willChange: 'transform'
            }
          }),
          h('div', { style: { position: 'absolute', inset: 0, pointerEvents: 'none', background: moodStyle.tint } }),
          h('div', { style: { position: 'absolute', inset: 0, pointerEvents: 'none', background: moodStyle.glow } }),
          h('div', { style: { position: 'absolute', inset: 0, pointerEvents: 'none', background: 'linear-gradient(to top, rgba(19,16,24,0.65), transparent, rgba(19,16,24,0.18))' } }),
          h(EmberOverlayCanvas, { mood: resolvedMood, weather: props.weather || '阴霾', density: 'compact' }),
          h('div', {
            style: {
              position: 'absolute', inset: 0, zIndex: 2,
              transform: 'translate3d(calc(var(--px) * 7px), calc(var(--py) * 5px), 0)',
              transition: 'transform 160ms ease-out'
            }
          },
            WAGON_PINS.map(function (pin) {
              var lvl = lvls[pin.id] || 1;
              return h('button', {
                key: pin.id,
                type: 'button',
                className: 'ac-diorama-pin ac-mono',
                style: { left: pin.x, top: pin.y },
                onClick: function () { if (props.onExpand) props.onExpand(pin.id); }
              },
                h('span', { style: { width: 6, height: 6, background: '#f0cb7f', transform: 'rotate(45deg)', flexShrink: 0 } }),
                h('span', null, pin.label + ' Lv.' + lvl)
              );
            })
          )
        ),
        h('div', { className: 'ac-row ac-mono', style: { padding: '6px 11px', background: '#1c1824', borderTop: '1px solid #322a3a', fontSize: 10, color: '#b8ae9c' } },
          h('span', null, '铁炉 Lv.' + lvls.forge + ' · 医疗 Lv.' + lvls.infirmary + ' · 主帅 Lv.' + lvls.command),
          h('span', { className: 'ac-gold' }, '点击车厢标牌检视特写')
        )
      );
    }

    function CaravanOverlayModal(props) {
      var ui = props.ui;
      var st = props.state;
      var car = st.caravan;
      var node = props.node;
      var stFocus = useState(props.initialFocus || 'overview');
      var focus = stFocus[0], setFocus = stFocus[1];
      var stMood = useState('auto');
      var lightingMood = stMood[0], setLightingMood = stMood[1];
      var stPar = useState(true);
      var parallaxOn = stPar[0], setParallaxOn = stPar[1];
      var stDock = useState(false);
      var dockCollapsed = stDock[0], setDockCollapsed = stDock[1];
      var stRed = useState(false);
      var reducedMotion = stRed[0], setReducedMotion = stRed[1];

      var hostRef = useRef(null);
      var targetRef = useRef({ x: 0, y: 0 });
      var rafRef = useRef(null);

      useEffect(function () {
        setFocus(props.initialFocus || 'overview');
      }, [props.initialFocus]);

      useEffect(function () {
        setReducedMotion(Boolean(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches));
        function onKey(e) {
          if (e.key === 'Escape') props.onClose();
          if (e.key === 'h' || e.key === 'H') setDockCollapsed(function (v) { return !v; });
        }
        window.addEventListener('keydown', onKey);
        return function () {
          window.removeEventListener('keydown', onKey);
          if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
        };
      }, [props.onClose]);

      var activeParallax = parallaxOn && !reducedMotion;
      function scheduleParallax(nx, ny) {
        if (!activeParallax) return;
        targetRef.current.x = nx;
        targetRef.current.y = ny;
        if (rafRef.current === null) {
          rafRef.current = requestAnimationFrame(function () {
            rafRef.current = null;
            if (hostRef.current) {
              hostRef.current.style.setProperty('--px', targetRef.current.x.toFixed(3));
              hostRef.current.style.setProperty('--py', targetRef.current.y.toFixed(3));
            }
          });
        }
      }

      var hull = Number(car.hull || 0);
      var maxHull = Math.max(1, Number(car.maxHull || 100));
      var hullPct = Math.max(0, Math.min(100, Math.round((hull / maxHull) * 100)));
      var hullColor = hullPct <= 35 ? '#cf6863' : hullPct <= 65 ? '#c89b54' : '#7db388';
      var resolvedMood = resolveDioramaMood(lightingMood, st.hour);
      var moodStyle = getDioramaMoodStyle(resolvedMood, focus);
      var meta = WAGON_META[focus] || WAGON_META.overview;

      var specBadge = '三驾编队 · 总耐久 ' + hull + '/' + maxHull + ' (' + hullPct + '%)';
      var specBonus = '铁炉 Lv.' + car.forgeLevel + ' · 医疗 Lv.' + car.infirmaryLevel + ' · 主帅 Lv.' + car.wagonsLevel + ' · 点击画中车厢进入特写';
      if (focus === 'forge') {
        specBadge = '随车铁匠炉 · Lv.' + car.forgeLevel + '/2';
        specBonus = car.forgeLevel >= 2 ? '高级鼓风炉已就位 · 驻扎修车回复显著提升' : '基础随车炉灶 · 升级至 Lv.2 可大幅提高修车效率';
      } else if (focus === 'infirmary') {
        specBadge = '医疗篷车 · Lv.' + car.infirmaryLevel + '/2';
        specBonus = car.infirmaryLevel >= 2 ? '精致草药悬架与熏香室 · 养伤同伴过夜额外加速回血' : '基础包扎篷布 · 升级至 Lv.2 可提高养伤同伴过夜恢复';
      } else if (focus === 'command') {
        specBadge = '主帅装甲厢车 · Lv.' + car.wagonsLevel + '/3';
        specBonus = '车队装甲加固等级 ' + car.wagonsLevel + ' · 当前总车体上限 ' + maxHull + '（每级 +20 上限）';
      }

      return h('div', {
        ref: hostRef,
        className: 'ac-overlay ac-anim-pop',
        style: {
          '--px': '0', '--py': '0',
          background: 'rgba(8, 7, 10, 0.96)',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: 0,
          userSelect: 'none'
        },
        onMouseMove: function (e) {
          if (!activeParallax) return;
          var rect = e.currentTarget.getBoundingClientRect();
          var nx = ((e.clientX - rect.left) / Math.max(1, rect.width) - 0.5) * 2;
          var ny = ((e.clientY - rect.top) / Math.max(1, rect.height) - 0.5) * 2;
          scheduleParallax(nx, ny);
        },
        onMouseLeave: function () { scheduleParallax(0, 0); }
      },
        node && node.backdropFile
          ? h('img', {
              src: ui.assetUrl(node.backdropFile),
              alt: '',
              'aria-hidden': 'true',
              style: {
                position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', opacity: 0.18,
                pointerEvents: 'none',
                transform: 'scale(1.08) translate3d(calc(var(--px) * -10px), calc(var(--py) * -8px), 0)',
                transition: 'transform 180ms ease-out'
              }
            })
          : null,
        h('div', { style: { position: 'absolute', inset: 0, pointerEvents: 'none', background: 'linear-gradient(to bottom, rgba(9,8,11,0.85), rgba(9,8,11,0.45), rgba(9,8,11,0.95))' } }),

        // Header
        h('div', { style: { position: 'relative', zIndex: 10, width: '100%', padding: '11px 20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 14, borderBottom: '1px solid rgba(44,37,40,0.85)', background: 'rgba(13,11,15,0.9)' } },
          h('div', { style: { display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 } },
            node && node.backdropFile
              ? h('img', { src: ui.assetUrl(node.backdropFile), alt: node.name, style: { width: 48, height: 36, borderRadius: 4, objectFit: 'cover', border: '1px solid #4a3c2a', flexShrink: 0 } })
              : null,
            h('div', { style: { minWidth: 0 } },
              h('div', { className: 'ac-disp', style: { fontSize: 15, fontWeight: 700, color: '#f4ecda', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' } }, '灰轮行会 · ' + meta.label + ' 2.5D 绘卷沙盘'),
              h('div', { className: 'ac-mono', style: { fontSize: 11, color: '#9e9484' } },
                '驻扎于 ' + (node ? node.name : '苔石古堡暗桩') + ' · ' + (st.weather || '冷雾') + ' · ',
                h('span', { style: { color: hullColor } }, '耐久 ' + hull + '/' + maxHull + ' (' + hullPct + '%)')
              )
            )
          ),
          h('div', { style: { display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 } },
            focus !== 'overview'
              ? h('button', { type: 'button', className: 'ac-btn ac-btn-gold', onClick: function () { setFocus('overview'); } }, '返回全列编队')
              : null,
            h('button', { type: 'button', className: 'ac-btn', onClick: props.onClose }, '✕ 返回编年史')
          )
        ),

        // Main Framed Canvas
        h('div', { style: { position: 'relative', zIndex: 10, flex: 1, minHeight: 0, width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px 24px' } },
          h('div', {
            style: {
              position: 'relative',
              width: '100%',
              maxWidth: focus === 'overview' ? 980 : 840,
              aspectRatio: focus === 'overview' ? '16 / 9' : '4 / 3',
              maxHeight: '100%',
              borderRadius: 12,
              overflow: 'hidden',
              border: '1px solid #5a4731',
              background: '#0e0c10',
              boxShadow: '0 24px 64px rgba(0,0,0,0.75)'
            }
          },
            BrassCornerFiligree('brass'),
            h('img', {
              key: focus,
              src: ui.assetUrl(meta.plate),
              alt: meta.label + ' 2.5D 油画场景',
              style: {
                width: '100%', height: '100%', objectFit: 'cover',
                filter: moodStyle.filter,
                transform: activeParallax
                  ? 'perspective(1200px) rotateX(calc(var(--py) * -1.6deg)) rotateY(calc(var(--px) * 2.1deg)) scale(1.055) translate3d(calc(var(--px) * 9px), calc(var(--py) * 7px), 0)'
                  : 'scale(1.02)',
                transition: 'transform 180ms ease-out, filter 450ms ease',
                willChange: 'transform'
              }
            }),
            h('div', { style: { position: 'absolute', inset: 0, pointerEvents: 'none', background: moodStyle.tint } }),
            h('div', { style: { position: 'absolute', inset: 0, pointerEvents: 'none', background: moodStyle.glow } }),
            h('div', { style: { position: 'absolute', inset: 0, pointerEvents: 'none', background: 'linear-gradient(to top, rgba(18,15,23,0.82), transparent, rgba(18,15,23,0.15))' } }),
            h(EmberOverlayCanvas, { mood: resolvedMood, weather: st.weather || '阴霾', density: 'normal' }),
            focus === 'overview'
              ? h('div', {
                  style: {
                    position: 'absolute', inset: 0, zIndex: 2,
                    transform: activeParallax ? 'translate3d(calc(var(--px) * 14px), calc(var(--py) * 10px), 0)' : 'none',
                    transition: 'transform 180ms ease-out'
                  }
                },
                  WAGON_PINS.map(function (pin) {
                    var lvl = pin.id === 'forge' ? car.forgeLevel : pin.id === 'infirmary' ? car.infirmaryLevel : car.wagonsLevel;
                    return h('button', {
                      key: pin.id,
                      type: 'button',
                      className: 'ac-diorama-pin ac-mono',
                      style: { left: pin.x, top: pin.y, padding: '4px 10px', fontSize: 12 },
                      onClick: function () { setFocus(pin.id); }
                    },
                      h('span', { style: { width: 8, height: 8, background: '#f0cb7f', transform: 'rotate(45deg)', flexShrink: 0 } }),
                      h('span', null, WAGON_META[pin.id].label + ' · Lv.' + lvl + ' 👁')
                    );
                  })
                )
              : null,
            h('div', {
              style: {
                position: 'absolute', left: 0, right: 0, bottom: 0, zIndex: 3, pointerEvents: 'none',
                padding: '16px 22px',
                background: 'linear-gradient(to top, rgba(18,15,23,0.92), rgba(18,15,23,0.65), transparent)',
                display: 'flex', flexWrap: 'wrap', alignItems: 'flex-end', justifyContent: 'space-between', gap: 10
              }
            },
              h('div', { style: { maxWidth: 580 } },
                h('div', { className: 'ac-gold', style: { fontSize: 12, fontWeight: 700 } }, '✦ ' + specBadge),
                h('div', { style: { fontSize: 12, color: '#ebe2ce', marginTop: 4 } }, meta.lore)
              ),
              h('div', { className: 'ac-mono', style: { fontSize: 11, color: '#c7bba7' } }, specBonus)
            )
          )
        ),

        // Bottom Collapsible Dock
        h('div', { style: { position: 'relative', zIndex: 10, width: '100%', padding: '0 16px 12px', display: 'flex', justifyContent: 'center' } },
          h('div', { style: { width: '100%', maxWidth: 900, borderRadius: 8, border: '1px solid #3a3130', background: 'rgba(18,15,20,0.95)', overflow: 'hidden' } },
            h('div', { className: 'ac-row', style: { padding: '8px 14px', borderBottom: dockCollapsed ? 'none' : '1px solid #252028' } },
              h('span', { className: 'ac-gold', style: { fontSize: 12, fontWeight: 600 } }, '✦ ' + meta.subtitle),
              h('button', {
                type: 'button',
                className: 'ac-btn',
                style: { padding: '4px 9px', fontSize: 11 },
                onClick: function () { setDockCollapsed(function (v) { return !v; }); }
              }, dockCollapsed ? '▲ 展开控制栏 (H)' : '▼ 收起画栏 (H)')
            ),
            !dockCollapsed
              ? h('div', { style: { padding: '10px 14px', display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 10 } },
                  h('div', { style: { display: 'flex', flexWrap: 'wrap', gap: 6 } },
                    ['overview', 'forge', 'infirmary', 'command'].map(function (fk) {
                      return h('button', {
                        key: fk,
                        type: 'button',
                        className: 'ac-btn' + (focus === fk ? ' ac-btn-gold' : ''),
                        onClick: function () { setFocus(fk); }
                      }, WAGON_META[fk].label);
                    })
                  ),
                  h('div', { style: { display: 'flex', flexWrap: 'wrap', gap: 6 } },
                    [['auto', '随游戏时辰'], ['campfire', '夜巡篝火'], ['dusk', '暮色行军'], ['day', '白昼检视']].map(function (m) {
                      return h('button', {
                        key: m[0],
                        type: 'button',
                        className: 'ac-btn' + (lightingMood === m[0] ? ' ac-btn-gold' : ''),
                        onClick: function () { setLightingMood(m[0]); }
                      }, m[1]);
                    }),
                    h('button', {
                      type: 'button',
                      disabled: reducedMotion,
                      className: 'ac-btn' + (activeParallax ? ' ac-btn-emerald' : ''),
                      onClick: function () { setParallaxOn(function (v) { return !v; }); }
                    }, '2.5D 视差 ' + (activeParallax ? '开' : '关'))
                  )
                )
              : null
          )
        )
      );
    }

    var ITEM_ZH = {
      iron_scrap: '粗炼铁锭',
      ancient_relic: '裂纹旧银徽',
      ashen_salt: '禁忌灰烬盐',
      rations: '行军口粮',
      torch: '松脂火把',
      herb_poultice: '安神苦艾膏',
      fire_oil: '封蜡火油',
      smoke_powder: '致盲石灰粉',
      silver_bolts: '镀银弩矢',
      incense: '祈祷熏香',
      bandage: '止血绷带',
      scroll_fireball: '火球残卷',
      repair_kit: '车轴修补包'
    };

    function InteractiveParchmentMap(props) {
      var ui = props.ui;
      var world = props.world;
      var nodes = world.nodes || [];
      var anchors = world.anchors || {};
      var currentId = props.currentNodeId;
      var selectedId = props.selectedNodeId;
      var activeSet = {};
      (props.activeContractNodeIds || []).forEach(function (id) { activeSet[id] = true; });
      var bossSet = {};
      (props.bossNodeIds || []).forEach(function (id) { bossSet[id] = true; });

      var curNode = nodes.find(function (n) { return n.id === currentId; }) || nodes[0];
      var selNode = nodes.find(function (n) { return n.id === selectedId; }) || curNode;
      var fromAnchor = (curNode && (anchors[curNode.id] || curNode.pos)) || [50, 50];
      var toAnchor = (selNode && (anchors[selNode.id] || selNode.pos)) || fromAnchor;

      return h('div', { className: 'ac-map-box' },
        h('img', {
          src: ui.assetUrl('atlas/illuminated.jpg'),
          alt: '碎疆走廊手绘羊皮纸大舆图',
          style: { position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', filter: 'brightness(1.1) contrast(1.06) saturate(1.05)' }
        }),
        h('div', { style: { position: 'absolute', inset: 0, pointerEvents: 'none', boxShadow: 'inset 0 0 24px rgba(9,7,10,0.45)' } }),
        selNode && curNode && selNode.id !== curNode.id ? h(RouteInkCanvas, { from: fromAnchor, to: toAnchor }) : null,
        nodes.map(function (n) {
          var anc = anchors[n.id] || n.pos || [50, 50];
          var isCur = n.id === currentId;
          var isSel = n.id === selectedId;
          var hasBoss = Boolean(bossSet[n.id]);
          var hasCon = Boolean(activeSet[n.id]);
          var hrs = (props.travelHours && props.travelHours[n.id]) || 0;
          var diaBorder = isCur ? '#f5d284' : isSel ? '#f4ecda' : n.danger >= 3 ? '#a84a46' : n.hasMarket ? '#6ca17a' : '#7c6a53';
          var diaBg = isCur ? '#2b2012' : isSel ? '#241d16' : n.danger >= 3 ? 'rgba(38,18,21,0.95)' : n.hasMarket ? 'rgba(19,33,24,0.95)' : 'rgba(23,20,27,0.95)';
          var iconGlyph = isCur ? '⚑' : n.hasMarket ? '⚖' : n.danger >= 3 ? '☠' : '⛨';
          var iconClr = isCur ? '#f7d88c' : isSel ? '#f4ecda' : n.danger >= 3 ? '#e07670' : n.hasMarket ? '#84ba92' : '#d8cbb4';
          return h('button', {
            key: n.id,
            type: 'button',
            className: 'ac-map-node',
            style: { left: anc[0] + '%', top: anc[1] + '%' },
            onClick: function () { props.onSelectNode(n.id); }
          },
            h('div', { style: { position: 'relative' } },
              h('div', {
                className: 'ac-map-diamond',
                style: {
                  width: props.large ? 27 : 23,
                  height: props.large ? 27 : 23,
                  background: diaBg,
                  borderColor: diaBorder
                }
              },
                h('span', { style: { transform: 'rotate(-45deg)', fontSize: props.large ? 12 : 10, color: iconClr, lineHeight: 1 } }, iconGlyph)
              ),
              (hasBoss || hasCon)
                ? h('span', {
                    title: hasBoss ? '终局首领盘踞' : '委托目标地',
                    style: {
                      position: 'absolute', top: -5, right: -8, width: 9, height: 9,
                      transform: 'rotate(45deg)', border: '1px solid #0d0b0e',
                      background: hasBoss ? '#e0605a' : '#e6c27a'
                    }
                  })
                : null
            ),
            h('div', { className: 'ac-map-tag' + (isCur ? ' cur' : isSel ? ' sel' : '') },
              h('div', { style: { fontWeight: 700, fontSize: props.large ? 11 : 10 } }, n.name),
              h('div', { className: 'ac-mono', style: { fontSize: props.large ? 10 : 9, color: isCur ? '#e6c27a' : isSel ? '#f4d799' : '#b4a996' } },
                isCur ? '驻扎中' : hrs + 'h' + (n.hasMarket ? ' · 商市' : '')
              )
            )
          );
        })
      );
    }

    function AtlasOverlayModal(props) {
      var ui = props.ui;
      var st = props.state;
      var world = props.world;
      var travelHours = props.travelHours || {};
      var stSel = useState(props.initialNodeId || st.nodeId);
      var selId = stSel[0], setSelId = stSel[1];

      useEffect(function () {
        function onKey(e) { if (e.key === 'Escape') props.onClose(); }
        window.addEventListener('keydown', onKey);
        return function () { window.removeEventListener('keydown', onKey); };
      }, [props.onClose]);

      var nodes = world.nodes || [];
      var cur = nodes.find(function (n) { return n.id === st.nodeId; }) || nodes[0];
      var sel = nodes.find(function (n) { return n.id === selId; }) || cur;
      var hours = travelHours[sel.id] || 0;
      var hasForced = (st.unlockedPerks || []).indexOf('forced_march') >= 0;
      var hasAstro = (st.equippedRelics || []).indexOf('bronze_astrolabe') >= 0;
      var baseFuel = sel.id === cur.id ? 0 : hasForced ? 1 : Math.max(1, Math.ceil(hours / 3));
      var fuelCost = sel.id === cur.id ? 0 : (hasAstro ? Math.max(1, baseFuel - 1) : baseFuel);
      var canTravel = st.sceneMode !== 'crisis' && !st.activeDilemma;

      var activeCons = (st.contracts || []).filter(function (c) { return c.status === 'active'; });
      var activeConNodeIds = activeCons.map(function (c) { return c.targetNodeId; });
      var bossNodeIds = activeCons.filter(function (c) { return Boolean(c.spawnsBossId); }).map(function (c) { return c.targetNodeId; });
      var selCons = (st.contracts || []).filter(function (c) {
        return c.targetNodeId === sel.id && (c.status === 'active' || c.status === 'available');
      });
      var marketEntries = sel.marketMultiplier ? Object.keys(sel.marketMultiplier) : [];

      return h('div', { className: 'ac-overlay', onClick: props.onClose },
        h('div', { className: 'ac-modal ac-anim-pop', style: { maxWidth: 1080 }, onClick: function (e) { e.stopPropagation(); } },
          BrassCornerFiligree('brass'),
          h('div', { className: 'ac-modal-head' },
            h('div', { style: { minWidth: 0 } },
              h('div', { className: 'ac-disp', style: { fontSize: 16, fontWeight: 700, color: '#faf3e2' } }, '🧭 碎疆走廊战略沙盘舆图'),
              h('div', { className: 'ac-mono ac-muted' },
                '当前驻扎：' + cur.name + ' · 车队燃料余量 ×' + st.caravan.fuel + (hasForced ? ' · 已掌握夜行急行军（省燃料）' : '')
              )
            ),
            h('button', { type: 'button', className: 'ac-btn', onClick: props.onClose }, '✕ 收起舆图')
          ),
          h('div', { className: 'ac-modal-body', style: { padding: 0 } },
            h('div', { style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))' } },
              // Map side
              h('div', { style: { padding: 18, background: '#15121c', borderRight: '1px solid #362e3e', display: 'flex', flexDirection: 'column', gap: 12 } },
                h(InteractiveParchmentMap, {
                  ui: ui, world: world, currentNodeId: st.nodeId, selectedNodeId: sel.id,
                  travelHours: travelHours, activeContractNodeIds: activeConNodeIds, bossNodeIds: bossNodeIds,
                  onSelectNode: setSelId, large: true
                }),
                h('div', { className: 'ac-row ac-muted', style: { flexWrap: 'wrap', fontSize: 11 } },
                  h('div', { style: { display: 'flex', flexWrap: 'wrap', gap: 12 } },
                    h('span', null, '⚑ 车队驻地'),
                    h('span', { className: 'ac-green' }, '⚖ 商路集镇'),
                    h('span', { className: 'ac-red' }, '☠ 高危禁区'),
                    h('span', { className: 'ac-gold' }, '◆ 进行中委托'),
                    h('span', { className: 'ac-red' }, '◆ 终局首领')
                  ),
                  h('span', { className: 'ac-mono' }, '点选据点铭牌规划路线')
                )
              ),
              // Inspector side
              h('div', { style: { padding: 18, background: '#1c1824', display: 'flex', flexDirection: 'column', gap: 13 } },
                h('div', { style: { position: 'relative', aspectRatio: '16/9', borderRadius: 6, overflow: 'hidden', border: '1px solid #52453b', background: '#14111a' } },
                  h('img', { src: ui.assetUrl(sel.backdropFile), alt: sel.name, style: { width: '100%', height: '100%', objectFit: 'cover', filter: 'brightness(1.12) contrast(1.05)' } }),
                  h('div', { style: { position: 'absolute', inset: 0, background: 'linear-gradient(to top, #1c1824, transparent, rgba(0,0,0,0.15))' } }),
                  h('div', { className: 'ac-row', style: { position: 'absolute', left: 12, right: 12, bottom: 10, alignItems: 'flex-end' } },
                    h('div', null,
                      h('div', { className: 'ac-disp', style: { fontSize: 17, fontWeight: 700, color: '#faf3e2' } }, sel.name),
                      h('div', { style: { fontSize: 11, color: '#e3d9c3' } }, sel.subtitle)
                    ),
                    h('span', { className: 'ac-mono ' + (sel.danger >= 3 ? 'ac-red' : sel.danger === 2 ? 'ac-gold' : 'ac-green'), style: { fontSize: 11 } },
                      sel.danger === 1 ? '低危' : sel.danger === 2 ? '中危' : '高危巢穴'
                    )
                  )
                ),
                StatGaugeBar(
                  '据点危险评级', sel.danger, 3, 3,
                  sel.danger >= 3 ? 'crimson' : sel.danger === 2 ? 'brass' : 'emerald',
                  sel.danger === 1 ? '相对安稳' : sel.danger === 2 ? '戒备行军' : '凶险死地',
                  false
                ),
                h('p', { style: { margin: 0, fontSize: 12, color: '#cfc5b0', lineHeight: 1.6 } }, sel.desc),
                (sel.lootPool && sel.lootPool.length)
                  ? h('div', { className: 'ac-card', style: { background: '#18141c', padding: 10 } },
                      h('div', { style: { fontSize: 11, fontWeight: 700, color: '#d7ccb8', marginBottom: 7 } }, '当地常见产出与探索物资'),
                      h('div', { style: { display: 'flex', flexWrap: 'wrap', gap: 6 } },
                        sel.lootPool.map(function (lid) {
                          return h('div', { key: lid, style: { display: 'flex', alignItems: 'center', gap: 6, padding: '2px 8px 2px 3px', borderRadius: 4, background: '#110f14', border: '1px solid #2a242d' } },
                            h(ItemArtPlate, { ui: ui, itemId: lid, name: ITEM_ZH[lid] || lid, size: 'sm' }),
                            h('span', { style: { fontSize: 11, color: '#d8ceb8' } }, ITEM_ZH[lid] || lid)
                          );
                        })
                      )
                    )
                  : null,
                sel.hasMarket && marketEntries.length
                  ? h('div', { className: 'ac-card', style: { background: '#19151c', padding: 10 } },
                      h('div', { className: 'ac-green', style: { fontSize: 11.5, fontWeight: 700, marginBottom: 5 } }, '⚖ 行商物价与套利风声'),
                      h('div', { className: 'ac-mono', style: { display: 'flex', flexWrap: 'wrap', gap: '4px 12px', fontSize: 11 } },
                        marketEntries.map(function (iid) {
                          var mult = sel.marketMultiplier[iid];
                          var pct = Math.round((mult - 1) * 100);
                          return h('span', { key: iid, className: pct >= 0 ? 'ac-gold' : 'ac-muted' },
                            (ITEM_ZH[iid] || iid) + ' ' + (pct >= 0 ? '+' + pct : pct) + '%'
                          );
                        })
                      )
                    )
                  : null,
                selCons.length
                  ? h('div', { style: { display: 'flex', flexDirection: 'column', gap: 7 } },
                      EngravedDivider('当地密约悬赏'),
                      selCons.map(function (ct) {
                        return h('div', { key: ct.id, className: 'ac-card ' + (ct.spawnsBossId ? 'ac-card-crimson' : ''), style: { padding: 9 } },
                          h('div', { className: 'ac-row' },
                            h('strong', { style: { fontSize: 12 } }, (ct.spawnsBossId ? '☠ ' : '📜 ') + ct.title),
                            h('span', { className: 'ac-gold ac-mono' }, ct.rewardGold + 'G')
                          ),
                          h('div', { className: 'ac-muted', style: { marginTop: 3 } },
                            ct.factionName + ' · ' + (ct.status === 'active' ? '进行中' : '可在委托板接取') + ' · 限第 ' + ct.deadlineDay + ' 天'
                          )
                        );
                      })
                    )
                  : null,
                h('div', { className: 'ac-row', style: { paddingTop: 10, borderTop: '1px solid #29232a', marginTop: 'auto' } },
                  sel.id === cur.id
                    ? h('span', { className: 'ac-gold', style: { fontSize: 12 } }, '📍 车队当前驻扎于此')
                    : h('span', { className: 'ac-mono ac-muted' }, '迁徙耗时 ' + hours + 'h · 消耗燃料 ×' + fuelCost),
                  sel.id !== cur.id
                    ? h('button', {
                        type: 'button',
                        disabled: props.busy || !canTravel || st.caravan.fuel < fuelCost,
                        className: 'ac-btn ac-btn-primary',
                        onClick: function () { props.onTravel(sel.id); props.onClose(); }
                      }, st.caravan.fuel < fuelCost ? '燃料不足' : !canTravel ? '危机/抉择中无法迁徙' : '拔营前往')
                    : null
                )
              )
            )
          )
        )
      );
    }

    var IDEAL_ZH = {
      order: { label: '秩序誓言', hint: '坚守律法与战地底线，厌恶滥杀与脏活' },
      pragmatic: { label: '实用黑脉', hint: '重契约与酬金效率，轻视空洞荣誉' },
      outcast: { label: '荒野游侠', hint: '信赖矢囊与生存直觉，少言务实' },
      craft: { label: '工匠炉火', hint: '视三驾马车为家园，精于锻铁护轴' }
    };

    var SIGNATURE_SKILL_MAP = {
      aldric: { name: '重盾护阵', desc: '战时举起塔盾承担减伤，大幅压制敌方阵线扑击。' },
      vespera: { name: '灰烬神术', desc: '凭 1 环法术位施展曳光圣击或疗伤真言，克制灵体。' },
      kael: { name: '冷箭狙杀', desc: '消耗镀银弩矢高精度穿透射击，专破畸变与灵体弱点。' },
      mira: { name: '铁锤破甲', desc: '重锻锤震碎重甲并强制压制敌军，过夜高效修缮车体。' },
      seraphina: { name: '圣光祷言', desc: '重装钉锤与战地治愈祷言兼备，挽救濒死同伴。' },
      baron: { name: '铁锹破防', desc: '掘墓铁锹专攻不死关节要害，且极度抗压镇定。' }
    };

    var ASSIGN_FULL = [
      { id: 'escort', label: '随行', desc: '参与对话与战斗' },
      { id: 'guard', label: '守备', desc: '留守大篷车哨戒' },
      { id: 'forage', label: '踩点', desc: '外出搜集口粮' },
      { id: 'forge', label: '修车', desc: '过夜修复车体' },
      { id: 'rest', label: '养伤', desc: '篷内静养回血' }
    ];

    function CodexOverlayModal(props) {
      var ui = props.ui;
      var st = props.state;
      var world = props.world;
      var companions = props.companions || [];
      var stTab = useState('atlas');
      var tab = stTab[0], setTab = stTab[1];

      useEffect(function () {
        function onKey(e) { if (e.key === 'Escape') props.onClose(); }
        window.addEventListener('keydown', onKey);
        return function () { window.removeEventListener('keydown', onKey); };
      }, [props.onClose]);

      var enemies = world.enemies || [];
      var seenIds = (st && st.discoveredBestiary) || [];
      var completedCt = ((st && st.contracts) || []).filter(function (c) { return c.status === 'completed'; }).length;
      var factionIds = Object.keys(world.factions || {});

      return h('div', { className: 'ac-overlay', onClick: props.onClose },
        h('div', { className: 'ac-modal ac-anim-pop', onClick: function (e) { e.stopPropagation(); } },
          BrassCornerFiligree('brass'),
          h('div', { className: 'ac-modal-head', style: { flexWrap: 'wrap' } },
            h('div', { style: { minWidth: 0 } },
              h('div', { className: 'ac-disp', style: { fontSize: 16, fontWeight: 700, color: '#faf3e2' } }, '📖 碎疆行会见闻录'),
              h('div', { className: 'ac-mono ac-muted' },
                (st ? st.playerName + ' · ' + st.originTitle + ' · 第 ' + st.day + ' 天 · 已清剿 ' + (st.killsCount || 0) + ' 批强敌' : '行会百科与六位同行者列传')
              )
            ),
            h('div', { style: { display: 'flex', alignItems: 'center', gap: 8 } },
              h('div', { style: { display: 'flex', gap: 4, padding: 3, borderRadius: 6, background: '#201b29', border: '1px solid #3c3345' } },
                [['atlas', '🧭 风物志'], ['companions', '👥 群像录'], ['bestiary', '☠ 图鉴与战绩']].map(function (t) {
                  return h('button', {
                    key: t[0],
                    type: 'button',
                    className: 'ac-btn' + (tab === t[0] ? ' ac-btn-gold' : ''),
                    style: { padding: '4px 10px', fontSize: 11.5 },
                    onClick: function () { setTab(t[0]); }
                  }, t[1]);
                })
              ),
              h('button', { type: 'button', className: 'ac-btn', onClick: props.onClose }, '✕ 关闭')
            )
          ),

          h('div', { className: 'ac-modal-body ac-parchment' },
            tab === 'atlas'
              ? h('div', { style: { display: 'flex', flexDirection: 'column', gap: 14 } },
                  h('div', { className: 'ac-muted', style: { fontSize: 12 } }, '灰轮行会穿行碎疆走廊所绘的六处核心据点手记。点击任意据点可展开战略大舆图并规划行军路线。'),
                  h('div', { style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 14 } },
                    (world.nodes || []).map(function (n) {
                      var isHere = st && st.nodeId === n.id;
                      return h('div', { key: n.id, className: 'ac-card ' + (isHere ? 'ac-card-gold' : ''), style: { padding: 0, overflow: 'hidden', display: 'flex', flexDirection: 'column' } },
                        h('div', { style: { position: 'relative', aspectRatio: '16/9', overflow: 'hidden' } },
                          h('img', { src: ui.assetUrl(n.backdropFile), alt: n.name, style: { width: '100%', height: '100%', objectFit: 'cover', filter: 'brightness(1.12) contrast(1.05)' } }),
                          h('div', { style: { position: 'absolute', inset: 0, background: 'linear-gradient(to top, #201c28, transparent, rgba(0,0,0,0.15))' } }),
                          h('div', { className: 'ac-row', style: { position: 'absolute', left: 12, right: 12, bottom: 8, alignItems: 'flex-end' } },
                            h('div', null,
                              h('div', { className: 'ac-disp', style: { fontSize: 15, fontWeight: 700, color: '#faf3e2' } }, n.name),
                              h('div', { style: { fontSize: 11, color: '#e3d9c3' } }, n.subtitle)
                            ),
                            h('span', { className: 'ac-mono ' + (isHere ? 'ac-gold' : n.danger >= 3 ? 'ac-red' : 'ac-muted') },
                              isHere ? '当前驻扎' : '危险度 ' + (n.danger === 3 ? '★★★' : n.danger === 2 ? '★★' : '★')
                            )
                          )
                        ),
                        h('div', { style: { padding: 12, flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 10 } },
                          h('p', { style: { margin: 0, fontSize: 12, color: '#cfc5b0', lineHeight: 1.6 } }, n.desc),
                          h('div', { className: 'ac-row', style: { paddingTop: 8, borderTop: '1px solid #252028', fontSize: 11 } },
                            h('span', { className: 'ac-mono ac-muted' }, n.hasMarket ? '设行商市集 · 可交易补给' : '野外危险地段'),
                            props.onSelectMapNode
                              ? h('button', { type: 'button', className: 'ac-btn ac-btn-gold', style: { padding: '3px 9px', fontSize: 11 }, onClick: function () { props.onSelectMapNode(n.id); } }, '📍 在舆图检视')
                              : null
                          )
                        )
                      );
                    })
                  )
                )
              : null,

            tab === 'companions'
              ? h('div', { style: { display: 'flex', flexDirection: 'column', gap: 14 } },
                  h('div', { className: 'ac-card ac-card-gold', style: { padding: 0, overflow: 'hidden', display: 'grid', gridTemplateColumns: '190px 1fr', alignItems: 'center' } },
                    h('img', { src: ui.assetUrl('cover/ensemble.jpg'), alt: '灰轮行会群像画卷', style: { width: '100%', height: 130, objectFit: 'cover', objectPosition: 'center 22%' } }),
                    h('div', { style: { padding: '12px 16px' } },
                      h('div', { className: 'ac-disp ac-gold', style: { fontSize: 14, fontWeight: 700 } }, '灰轮行会 · 篝火边的一夜'),
                      h('p', { style: { margin: '5px 0 0', fontSize: 12, color: '#dfd5be', lineHeight: 1.6 } }, '六位随行或潜伏于碎疆酒馆的同行者档案。随着同行天数与信任度提升，各自深埋的隐秘将逐层解锁。')
                    )
                  ),
                  h('div', { style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(310px, 1fr))', gap: 12 } },
                    companions.map(function (c) {
                      var deadOrGone = !c.alive || c.departed;
                      var idealInfo = IDEAL_ZH[c.idealTag || 'order'] || IDEAL_ZH.order;
                      return h('div', { key: c.id, className: 'ac-card ' + (deadOrGone ? 'ac-card-crimson' : ''), style: { opacity: deadOrGone ? 0.78 : 1 } },
                        h('div', { style: { display: 'flex', gap: 12, alignItems: 'flex-start' } },
                          h('img', {
                            src: ui.assetUrl(c.portraitFile),
                            alt: c.name,
                            className: 'ac-portrait',
                            style: { width: 72, height: 72, filter: deadOrGone || !c.recruited ? 'grayscale(1)' : 'none' }
                          }),
                          h('div', { style: { minWidth: 0, flex: 1, display: 'flex', flexDirection: 'column', gap: 5 } },
                            h('div', { className: 'ac-row' },
                              h('strong', { className: 'ac-disp', style: { fontSize: 14.5, color: '#f4ecda' } }, c.name),
                              h('span', { className: 'ac-mono ' + (deadOrGone ? 'ac-red' : c.recruited ? 'ac-gold' : 'ac-muted'), style: { fontSize: 11 } },
                                deadOrGone ? (c.alive ? '已离队' : '已阵亡') : c.recruited ? (c.actionLabel || '在队') : ('待招募 (' + (c.recruitCost || 60) + 'G)')
                              )
                            ),
                            h('div', { style: { fontSize: 11.5, color: '#b8ae9c' } }, c.title + ' · ' + c.factionTag + ' · ' + idealInfo.label),
                            h('div', { className: 'ac-muted' }, c.role + ' · 日薪 ' + c.dailyWage + 'G'),
                            h('div', { style: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 } },
                              StatGaugeBar('体魄', c.hp, c.maxHp, 4, c.hp <= c.maxHp * 0.35 ? 'crimson' : 'emerald', null, true),
                              StatGaugeBar('信任', c.trust, 100, 4, 'azure', null, true)
                            )
                          )
                        ),
                        h('p', { style: { margin: '9px 0 0', fontSize: 12, color: '#cfc5b0', lineHeight: 1.55 } }, c.personaPrompt),
                        h('div', { style: { marginTop: 9, paddingTop: 8, borderTop: '1px solid #2c2532', display: 'flex', flexDirection: 'column', gap: 4 } },
                          h('div', { className: 'ac-row', style: { fontSize: 11 } },
                            h('span', { className: 'ac-muted' }, '人物隐秘阶梯'),
                            h('span', { className: 'ac-mono ac-gold' }, '已揭露 ' + (c.secretTier || 0) + '/3')
                          ),
                          (c.secretTier || 0) === 0
                            ? h('div', { className: 'ac-muted' }, '🔒 同行日久并建立信任后，方肯吐露过往真相')
                            : (c.secrets || []).filter(function (s) { return s.unlocked; }).map(function (s) {
                                return h('div', { key: s.tier, style: { fontSize: 11.5, color: '#e6dec8' } },
                                  h('span', { className: 'ac-gold' }, '[' + s.title + '] '),
                                  s.text
                                );
                              })
                        )
                      );
                    })
                  )
                )
              : null,

            tab === 'bestiary'
              ? h('div', { style: { display: 'flex', flexDirection: 'column', gap: 14 } },
                  h('div', { style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 10 } },
                    h('div', { className: 'ac-card' }, h('div', { className: 'ac-muted' }, '远征章回'), h('div', { className: 'ac-mono', style: { fontSize: 15, fontWeight: 700, marginTop: 4 } }, '第 ' + ((st && st.chapter) || 1) + ' 幕 · 第 ' + ((st && st.day) || 1) + ' 天')),
                    h('div', { className: 'ac-card' }, h('div', { className: 'ac-muted' }, '清剿强敌'), h('div', { className: 'ac-mono ac-gold', style: { fontSize: 15, fontWeight: 700, marginTop: 4 } }, ((st && st.killsCount) || 0) + ' 批')),
                    h('div', { className: 'ac-card' }, h('div', { className: 'ac-muted' }, '已结清悬赏'), h('div', { className: 'ac-mono ac-green', style: { fontSize: 15, fontWeight: 700, marginTop: 4 } }, completedCt + ' 份')),
                    h('div', { className: 'ac-card' }, h('div', { className: 'ac-muted' }, '异怪收录'), h('div', { className: 'ac-mono ac-gold', style: { fontSize: 15, fontWeight: 700, marginTop: 4 } }, seenIds.length + '/' + enemies.length))
                  ),
                  EngravedDivider('异怪与终局首领画鉴'),
                  h('div', { style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 12 } },
                    enemies.map(function (en) {
                      var seen = seenIds.indexOf(en.id) >= 0;
                      return h('div', { key: en.id, className: 'ac-card ' + (en.isBoss && seen ? 'ac-card-crimson' : ''), style: { display: 'flex', gap: 12, alignItems: 'flex-start' } },
                        seen
                          ? h(EnemyArtPlate, { ui: ui, templateId: en.id, name: en.name, isBoss: en.isBoss, size: 'lg' })
                          : h('div', { className: 'ac-disp', style: { width: 76, height: 76, borderRadius: 6, border: '1px solid #2c2730', background: '#100e12', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 20, color: '#554d42', flexShrink: 0 } }, '?'),
                        h('div', { style: { minWidth: 0, flex: 1, display: 'flex', flexDirection: 'column', gap: 4 } },
                          h('div', { className: 'ac-row' },
                            h('strong', { style: { fontSize: 13 } }, seen ? en.name : '？？？ · 未遭遇目标'),
                            h('span', { className: 'ac-mono ac-gold', style: { fontSize: 11 } }, seen ? ('HP ' + en.maxHp + ' · 攻 ' + en.attackPower) : (en.isBoss ? '终局首领' : '潜伏中'))
                          ),
                          seen
                            ? [
                                h('div', { key: 's', className: 'ac-muted' }, en.subtitle),
                                h('div', { key: 't', className: 'ac-red', style: { fontSize: 11 } }, en.trait),
                                h('div', { key: 'w', className: 'ac-green', style: { fontSize: 11 } }, '弱点策略：' + en.weaknessHint)
                              ]
                            : h('div', { className: 'ac-muted', style: { fontSize: 11.5 } }, '尚未在战斗中正面交锋。遭遇后将自动收录画鉴与破防弱点。')
                        )
                      );
                    })
                  ),
                  EngravedDivider('碎疆四方势力态势'),
                  h('div', { style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 10 } },
                    factionIds.map(function (fid) {
                      var fm = world.factions[fid];
                      var val = Number((st && st.factions && st.factions[fid]) || 0);
                      return h('div', { key: fid, className: 'ac-card', style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 } },
                        h('div', { style: { display: 'flex', alignItems: 'center', gap: 9, minWidth: 0 } },
                          FactionSigilSvg(fid),
                          h('div', { style: { minWidth: 0 } },
                            h('div', { style: { fontSize: 12.5, fontWeight: 700, color: '#f0e7d5' } }, fm.name),
                            h('div', { className: 'ac-muted', style: { whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' } }, fm.desc)
                          )
                        ),
                        h('span', { className: 'ac-mono ' + (val >= 20 ? 'ac-green' : val <= -15 ? 'ac-red' : 'ac-gold'), style: { fontSize: 12, fontWeight: 700, flexShrink: 0 } },
                          '🛡 ' + (val > 0 ? '+' + val : val)
                        )
                      );
                    })
                  )
                )
              : null
          )
        )
      );
    }

    function CompanionOverlayModal(props) {
      var ui = props.ui;
      var comp = props.comp;
      var st = props.state;
      var invMap = props.invMap || {};

      useEffect(function () {
        function onKey(e) { if (e.key === 'Escape') props.onClose(); }
        window.addEventListener('keydown', onKey);
        return function () { window.removeEventListener('keydown', onKey); };
      }, [props.onClose]);

      if (!comp) return null;
      var deadOrGone = !comp.alive || comp.departed;
      var ideal = IDEAL_ZH[comp.idealTag || 'order'] || IDEAL_ZH.order;
      var sig = SIGNATURE_SKILL_MAP[comp.id] || { name: '行会协同技', desc: '根据排班与在场编队，在战斗与营地夜巡中提供协同支援。' };
      var bandageQty = invMap.bandage || 0;
      var herbQty = invMap.herb_poultice || 0;
      var incenseQty = invMap.incense || 0;
      var boltsQty = invMap.silver_bolts || 0;
      var hpStatus = comp.hp <= comp.maxHp * 0.35 ? '重伤垂危' : comp.hp <= comp.maxHp * 0.7 ? '轻伤未愈' : '体魄稳健';
      var stressStatus = comp.stress >= 75 ? '濒临崩溃' : comp.stress >= 45 ? '神经紧绷' : '神智清醒';
      var trustStatus = comp.trust >= 75 ? '生死相托' : comp.trust >= 50 ? '信赖可靠' : '保持戒心';

      return h('div', { className: 'ac-overlay', onClick: props.onClose },
        h('div', { className: 'ac-modal ac-anim-pop', style: { maxWidth: 820 }, onClick: function (e) { e.stopPropagation(); } },
          BrassCornerFiligree('brass'),
          h('div', { className: 'ac-modal-head' },
            h('div', { style: { minWidth: 0 } },
              h('div', { className: 'ac-mono ac-gold', style: { fontSize: 11 } }, '人物档案 · ' + comp.factionTag + ' · ' + ideal.label),
              h('div', { className: 'ac-disp', style: { fontSize: 18, fontWeight: 700, color: '#faf3e2' } }, comp.name + ' · ' + comp.title)
            ),
            h('button', { type: 'button', className: 'ac-btn', onClick: props.onClose }, '✕ 关闭')
          ),
          h('div', { className: 'ac-modal-body ac-parchment' },
            h('div', { style: { display: 'grid', gridTemplateColumns: 'minmax(200px, 224px) 1fr', gap: 18, alignItems: 'start' } },
              // Left column
              h('div', { style: { display: 'flex', flexDirection: 'column', gap: 11 } },
                h('div', { style: { position: 'relative', width: '100%', aspectRatio: '1/1', borderRadius: 8, overflow: 'hidden', border: '1px solid #7c613d', background: '#17131e' } },
                  h('img', {
                    src: ui.assetUrl(comp.portraitFile),
                    alt: comp.name,
                    style: { width: '100%', height: '100%', objectFit: 'cover', filter: deadOrGone ? 'grayscale(1)' : 'none' }
                  }),
                  BrassCornerFiligree('brass'),
                  h('div', { className: 'ac-row ac-mono', style: { position: 'absolute', left: 0, right: 0, bottom: 0, padding: '8px 10px', background: 'linear-gradient(to top, rgba(18,15,23,0.92), transparent)', fontSize: 11 } },
                    h('span', { className: 'ac-gold' }, comp.role),
                    h('span', { className: deadOrGone ? 'ac-red' : comp.present ? 'ac-green' : 'ac-muted' },
                      deadOrGone ? (comp.alive ? '已离队' : '已阵亡') : comp.present ? '当前在场' : '留守/外派'
                    )
                  )
                ),
                h('div', { className: 'ac-card', style: { padding: 10, fontSize: 11.5 } },
                  h('div', { className: 'ac-row' },
                    h('span', { className: 'ac-muted' }, '行会日薪'),
                    h('span', { className: 'ac-mono ac-gold' }, '🪙 ' + comp.dailyWage + ' 第纳尔/日')
                  ),
                  h('div', { style: { marginTop: 8, paddingTop: 8, borderTop: '1px solid #322b3b' } },
                    h('div', { style: { fontWeight: 700, color: '#e6dcc8' } }, ideal.label),
                    h('div', { className: 'ac-muted', style: { marginTop: 3, lineHeight: 1.5 } }, ideal.hint)
                  )
                ),
                h('div', { className: 'ac-card ac-card-gold', style: { padding: 10 } },
                  h('div', { className: 'ac-gold', style: { fontSize: 12, fontWeight: 700 } }, '⚔ 拿手战技 · ' + sig.name),
                  h('div', { style: { fontSize: 11.5, color: '#dfd5be', marginTop: 4, lineHeight: 1.55 } }, sig.desc)
                ),
                !deadOrGone && comp.present
                  ? h('button', {
                      type: 'button',
                      className: 'ac-btn ac-btn-primary',
                      style: { width: '100%', padding: '9px 12px' },
                      onClick: function () { props.onClose(); props.onTalk('@' + comp.name + ' '); }
                    }, '💬 当面试探 / 私聊')
                  : null
              ),

              // Right column
              h('div', { style: { display: 'flex', flexDirection: 'column', gap: 13, minWidth: 0 } },
                h('div', { className: 'ac-card', style: { padding: 12 } },
                  h('p', { className: 'ac-chronicle-font', style: { margin: 0, fontSize: 13, color: '#ebe2ce', lineHeight: 1.65 } }, comp.personaPrompt)
                ),
                deadOrGone && comp.deathNote
                  ? h('div', { className: 'ac-card ac-card-crimson', style: { fontSize: 12, color: '#f6d3d0' } }, comp.deathNote)
                  : null,
                !deadOrGone
                  ? [
                      h('div', { key: 'dials', style: { display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 9 } },
                        RadialVitalDial(comp.hp, comp.maxHp, '生命体魄', hpStatus, comp.hp <= comp.maxHp * 0.35 ? 'crimson' : 'emerald'),
                        RadialVitalDial(comp.stress, 100, '精神压力', stressStatus, comp.stress >= 70 ? 'crimson' : 'brass'),
                        RadialVitalDial(comp.trust, 100, '行会信任', trustStatus, 'azure')
                      ),
                      (comp.maxSpellSlots > 0 || comp.maxAmmo > 0 || (comp.injuries && comp.injuries.length) || (comp.quirks && comp.quirks.length))
                        ? h('div', { key: 'res', className: 'ac-card', style: { background: '#121015', display: 'flex', flexDirection: 'column', gap: 7 } },
                            comp.maxSpellSlots > 0 ? StatGaugeBar('1 环法术位（另含 0 环戏法）', comp.spellSlots, comp.maxSpellSlots, comp.maxSpellSlots, 'azure', comp.spellSlots > 0 ? '可施法' : '已耗尽', true) : null,
                            comp.maxAmmo > 0 ? StatGaugeBar('镀银弩矢存量', comp.ammo, comp.maxAmmo, 5, 'brass', comp.ammo <= 2 ? '告急' : '充足', true) : null,
                            (comp.injuries && comp.injuries.length) ? h('div', { className: 'ac-red', style: { fontSize: 11.5 } }, '❤ 伤势记录：' + comp.injuries.join(' / ')) : null,
                            (comp.quirks && comp.quirks.length) ? h('div', { style: { fontSize: 11.5, color: '#d69a5c' } }, '⚠ 行为怪癖：' + comp.quirks.join(' / ')) : null
                          )
                        : null,
                      h('div', { key: 'care', style: { display: 'flex', flexDirection: 'column', gap: 7 } },
                        h('div', { className: 'ac-row' },
                          h('span', { style: { fontSize: 12, fontWeight: 700, color: '#d7ccb8' } }, '营地战地照料（0 Token）'),
                          h('span', { className: 'ac-mono ac-muted' }, '直接调拨行囊物资')
                        ),
                        h('div', { style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: 7 } },
                          h('button', {
                            type: 'button',
                            disabled: props.busy || bandageQty <= 0 || comp.hp >= comp.maxHp,
                            className: 'ac-btn',
                            style: { justifyContent: 'flex-start', padding: '7px 9px', textAlign: 'left' },
                            onClick: function () { props.onUseItem('bandage', comp.id); }
                          },
                            h(ItemArtPlate, { ui: ui, itemId: 'bandage', name: '止血亚麻绷带', size: 'sm', category: 'medical' }),
                            h('div', null,
                              h('div', { style: { fontSize: 11.5 } }, '包扎绷带 · 余 ' + bandageQty),
                              h('div', { className: 'ac-mono ac-green', style: { fontSize: 10 } }, '+14 HP · 清轻伤')
                            )
                          ),
                          h('button', {
                            type: 'button',
                            disabled: props.busy || herbQty <= 0,
                            className: 'ac-btn',
                            style: { justifyContent: 'flex-start', padding: '7px 9px', textAlign: 'left' },
                            onClick: function () { props.onUseItem('herb_poultice', comp.id); }
                          },
                            h(ItemArtPlate, { ui: ui, itemId: 'herb_poultice', name: '安神苦艾膏', size: 'sm', category: 'medical' }),
                            h('div', null,
                              h('div', { style: { fontSize: 11.5 } }, '敷苦艾膏 · 余 ' + herbQty),
                              h('div', { className: 'ac-mono ac-gold', style: { fontSize: 10 } }, '-18 压力 · 治感染')
                            )
                          ),
                          comp.maxSpellSlots > 0
                            ? h('button', {
                                type: 'button',
                                disabled: props.busy || incenseQty <= 0 || comp.spellSlots >= comp.maxSpellSlots,
                                className: 'ac-btn ac-btn-azure',
                                style: { justifyContent: 'flex-start', padding: '7px 9px', textAlign: 'left' },
                                onClick: function () { props.onUseItem('incense', comp.id); }
                              },
                                h(ItemArtPlate, { ui: ui, itemId: 'incense', name: '灰烬祈祷熏香', size: 'sm', category: 'tactical' }),
                                h('div', null,
                                  h('div', { style: { fontSize: 11.5 } }, '祈祷熏香 · 余 ' + incenseQty),
                                  h('div', { className: 'ac-mono ac-azure', style: { fontSize: 10 } }, '恢复 +1 环法术位')
                                )
                              )
                            : null,
                          comp.id === 'kael'
                            ? h('button', {
                                type: 'button',
                                disabled: props.busy || boltsQty <= 0 || comp.ammo >= comp.maxAmmo,
                                className: 'ac-btn ac-btn-emerald',
                                style: { justifyContent: 'flex-start', padding: '7px 9px', textAlign: 'left' },
                                onClick: function () { props.onUseItem('silver_bolts', comp.id); }
                              },
                                h(ItemArtPlate, { ui: ui, itemId: 'silver_bolts', name: '镀银弩矢束', size: 'sm', category: 'tactical' }),
                                h('div', null,
                                  h('div', { style: { fontSize: 11.5 } }, '补镀银矢 · 余 ' + boltsQty),
                                  h('div', { className: 'ac-mono ac-green', style: { fontSize: 10 } }, '+4 枚银弩矢')
                                )
                              )
                            : null
                        )
                      ),
                      h('div', { key: 'assign', style: { display: 'flex', flexDirection: 'column', gap: 6 } },
                        h('div', { style: { fontSize: 12, fontWeight: 700, color: '#d7ccb8' } }, '排班分工'),
                        h('div', { style: { display: 'grid', gridTemplateColumns: 'repeat(5, minmax(0, 1fr))', gap: 6 } },
                          ASSIGN_FULL.map(function (a) {
                            var active = comp.assignment === a.id;
                            return h('button', {
                              key: a.id,
                              type: 'button',
                              disabled: props.busy,
                              className: 'ac-btn' + (active ? ' ac-btn-gold' : ''),
                              style: { flexDirection: 'column', gap: 2, padding: '7px 4px', whiteSpace: 'normal' },
                              onClick: function () { props.onAssign(comp.id, a.id); }
                            },
                              h('span', { style: { fontWeight: 700 } }, a.label),
                              h('span', { className: 'ac-muted', style: { fontSize: 9.5 } }, a.desc)
                            );
                          })
                        )
                      )
                    ]
                  : null,
                EngravedDivider('秘密卷宗 (' + (comp.secretTier || 0) + '/3)'),
                h('div', { style: { display: 'flex', flexDirection: 'column', gap: 7 } },
                  (comp.secrets || []).map(function (sec) {
                    var unlocked = Boolean(sec.unlocked);
                    return h('div', {
                      key: sec.tier,
                      className: 'ac-card ' + (unlocked ? 'ac-card-gold' : ''),
                      style: { opacity: unlocked ? 1 : 0.72, padding: 10 }
                    },
                      h('div', { className: 'ac-row', style: { fontSize: 12 } },
                        h('span', { style: { fontWeight: 700 } }, (unlocked ? '🔓 ' : '🔒 ') + '第 ' + sec.tier + ' 阶 · ' + sec.title),
                        !unlocked
                          ? h('span', { className: 'ac-mono ac-muted', style: { fontSize: 10.5 } },
                              '第 ' + sec.minDay + ' 天 · 信任 ≥ ' + sec.minTrust + (st.day >= sec.minDay && comp.trust >= sec.minTrust ? '（即将揭晓）' : '')
                            )
                          : h('span', { className: 'ac-mono ac-gold', style: { fontSize: 10.5 } }, '✦ 已解封')
                      ),
                      unlocked ? h('p', { style: { margin: '6px 0 0', fontSize: 12, color: '#cfc5b0', lineHeight: 1.55 } }, sec.text) : null
                    );
                  })
                )
              )
            )
          )
        )
      );
    }
`;
