<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, ref, shallowRef } from 'vue';
import { onDataChange } from '../core/changes';
import FleetWorkDetail from './FleetWorkDetail.vue';
import type { WorkBoard } from './fleetWork';

const bridge = window.laFleetWork!;
const t = bridge.t;
const tp = bridge.tp;
const board = shallowRef<WorkBoard>();
const failed = ref(false);
const styles = ref('');
const pane = ref<'boats' | 'jobs' | 'detail'>('boats');
const root = ref<HTMLElement>();
const navHeading = ref<HTMLElement>();
const narrow = window.matchMedia('(max-width: 1100px)');
const boat = computed(() => board.value?.boats.find(b => b.id === board.value?.current?.id));
let host: HTMLElement | null;
let unsubscribe: (() => void) | undefined;
let refreshTimer: number | undefined;
let lastRequested: string | undefined;

function refresh() {
  try {
    const next = bridge.read();
    // Links from Maintenance, Job Assignment and the oil table can preselect a job.
    if (next.requestedItem && next.detail?.key === next.requestedItem && next.requestedItem !== lastRequested) {
      if (narrow.matches && pane.value !== 'detail' && board.value) show('detail');
      else pane.value = 'detail';
      lastRequested = next.requestedItem;
    } else if (!next.requestedItem) {
      lastRequested = undefined;
    }
    if (pane.value === 'detail' && !next.detail && !next.oil && !next.requestedItem) {
      pane.value = next.current ? 'jobs' : 'boats';
    }
    board.value = next;
    styles.value = bridge.styles();
    failed.value = false;
  } catch (err) {
    failed.value = true;
    console.error('[Fleet Work] Could not refresh the board', err);
  }
}

function show(next: typeof pane.value) {
  pane.value = next;
  if (!narrow.matches) return;
  void nextTick(() => {
    root.value?.scrollIntoView({ block: 'start' });
    navHeading.value?.focus({ preventScroll: true });
  });
}

function pickBoat(id: string) {
  bridge.boat(id);
  refresh();
  show('jobs');
}

function pickJob(key: string) {
  if (!boat.value) return;
  bridge.pick(boat.value.id, key);
  refresh();
  show('detail');
}

function filterStage(index: number) {
  bridge.stage(index);
  refresh();
  show('boats');
}

function filterBoats(key: string) {
  bridge.filter(key);
  refresh();
}

function addWork() {
  if (boat.value && board.value) bridge.pick(boat.value.id, board.value.requestedItem);
  bridge.add();
}

onMounted(() => {
  host = document.getElementById('fl-work-vue-host');
  host?.addEventListener('fleet-work-refresh', refresh);
  unsubscribe = onDataChange(({ kind }) => {
    if (!/^(remote:)?(fleet|boat|catalogue)/.test(kind)) return;
    window.clearTimeout(refreshTimer);
    refreshTimer = window.setTimeout(refresh, 100);
  });
  refresh();
});

onUnmounted(() => {
  host?.removeEventListener('fleet-work-refresh', refresh);
  unsubscribe?.();
  window.clearTimeout(refreshTimer);
});
</script>

<template>
  <div ref="root" class="flwv" :class="{ 'flwv-oil-open': board?.oil }" :data-pane="pane">
    <!-- Shared classic styles cover the existing photo, summary and oil tools. -->
    <div v-html="styles"></div>
    <div v-if="failed" role="alert" class="flw-card flwv-heading">
      {{ t('Could not load Fleet Work') }}
      <button type="button" class="flw-btn" @click="refresh">{{ t('Retry') }}</button>
    </div>
    <template v-if="board">
      <header class="flwv-overview">
        <div class="flw-top">
          <div class="flw-l">
            <b>{{ board.down }}</b>
            <span>{{ t('Boats down') }}
              <i>{{ board.fleet ? tp('of {0} · ', board.fleet) : '' }}{{ tp(board.open === 1 ? '{0} open item' : '{0} open items', board.open) }}</i>
            </span>
          </div>
          <h1 class="flw-wm"><i>LOVE ANDAMAN</i>FLEET (VUE)</h1>
          <div class="flw-chips">
            <span class="flw-chip"><b>{{ board.money }}</b> {{ t('tied up') }}</span>
            <span v-if="board.silent" class="flw-chip red"><b>{{ board.silent }}</b> {{ t('silent over 60 days') }}</span>
            <span v-if="board.noOwner" class="flw-chip amb"><b>{{ board.noOwner }}</b> {{ t('no owner') }}</span>
            <span v-html="board.oilChip"></span>
            <button v-if="board.can" type="button" class="flw-btn" @click="addWork">{{ t('+ Add work') }}</button>
          </div>
        </div>
        <nav v-if="board.tabs.length > 1" class="flw-tabs" aria-label="Fleet">
          <button v-for="tab in board.tabs" :key="tab.view" type="button" :class="{ on: tab.view === 'fl-work-vue' }"
            :aria-current="tab.view === 'fl-work-vue' ? 'page' : undefined" @click="bridge.nav(tab.view)">{{ tab.label }}</button>
        </nav>
      </header>
      <div v-if="board.oil" class="flwv-oil" v-html="board.oilHtml"></div>
      <template v-else>
        <div class="flw-stages flwv-stages">
          <button v-for="(stage, index) in board.stages" :key="index" type="button" class="flw-stg"
            :class="{ on: board.stage === index }" :aria-pressed="board.stage === index" @click="filterStage(index)">
            <span>{{ stage.label }}<i>{{ stage.description }}</i></span><b>{{ stage.count }}</b>
          </button>
        </div>
        <div class="flwv-mobile-nav">
          <button v-if="pane !== 'boats'" type="button" class="flw-btn" @click="show(pane === 'detail' ? 'jobs' : 'boats')">
            ‹ {{ t(pane === 'detail' ? 'Jobs' : 'Boats') }}
          </button>
          <strong ref="navHeading" tabindex="-1" class="flwv-nav-title">{{ pane === 'boats' ? 'Fleet (Vue)' : boat?.name }}</strong>
        </div>
        <div class="flwv-grid">
          <section class="flw-card flwv-boats" :aria-label="t('Boats')">
            <div class="flwv-heading">
              <h2 class="flw-kick">{{ t('Boats') }}</h2>
              <div class="flwv-actions">
                <button v-for="f in [{ key: 'work', label: 'With work', count: board.withWork }, { key: 'down', label: 'Down', count: board.down }, { key: 'all', label: 'All' }]"
                  :key="f.key" type="button" class="flw-fc" :class="{ on: board.filter === f.key }" :aria-pressed="board.filter === f.key"
                  @click="filterBoats(f.key)">{{ t(f.label) }} <i v-if="f.count !== undefined">{{ f.count }}</i></button>
              </div>
            </div>
            <div id="flw-bl" class="flw-scroll">
              <button v-for="b in board.boats" :key="b.id" type="button" class="flw-boat flwv-row" :class="{ on: b.id === boat?.id }" :data-id="b.id"
                :aria-pressed="b.id === boat?.id" @click="pickBoat(b.id)">
                <span v-html="b.avatar"></span>
                <span class="flwv-row-text"><b>{{ b.name }}</b>
                  <small>{{ [b.meta, b.sub].filter(Boolean).join(' · ') }}</small>
                  <span v-if="b.status" class="flw-pill" :data-status="b.state">{{ b.status }}</span>
                </span>
                <span class="flwv-count"><b class="mono">{{ b.count }}</b><small>{{ t('open') }}</small></span>
              </button>
              <p v-if="!board.boats.length" class="flw-empty">{{ t('No boats match this filter.') }}</p>
            </div>
          </section>

          <section class="flw-card flwv-jobs" :aria-label="t('Jobs')">
            <template v-if="board.current && boat">
              <div class="flwv-heading flwv-jobs-head">
                <div>
                  <h2>{{ boat.name }}</h2>
                  <small>{{ board.current.meta }}</small>
                  <span v-if="boat.status" class="flw-pill" :data-status="boat.state">{{ boat.status }}</span>
                </div>
                <button v-if="board.current.isBoat" type="button" class="flw-btn" @click="bridge.go('boat', '')">{{ t('Boat Status') }}</button>
              </div>
              <div v-if="board.current.blockers.length" class="flwv-blockers">
                <b>{{ t('What keeps this boat down:') }}</b> {{ board.current.blockers.join(' · ') }}
              </div>
              <div class="flwv-column-key flw-kick">{{ t('No.') }} · {{ t('Work') }} · {{ t('Stage') }}</div>
              <div id="flw-ml" class="flw-scroll" :key="boat.id">
                <section v-for="group in board.groups" :key="group.key">
                  <div class="flw-grp">
                    <b>{{ group.label }}</b><span>{{ group.sub }}</span><span class="mono" v-html="group.cost"></span>
                    <button v-if="group.link" type="button" class="flwv-link-button"
                      @click="'view' in group.link ? bridge.nav(group.link.view) : bridge.go(group.link.kind, group.link.id)">{{ group.link.label }}</button>
                  </div>
                  <button v-for="row in group.rows" :key="row.key" type="button" class="flw-row flwv-row flwv-job-row" :data-k="row.key"
                    :class="{ on: row.key === board.detail?.key }" :aria-pressed="row.key === board.detail?.key"
                    @click="pickJob(row.key)" @dblclick="!narrow.matches && board.detail && bridge.go(board.detail.kind, board.detail.id)">
                    <span class="flwv-job-id mono">{{ row.no }}</span>
                    <span class="flwv-row-text">
                      <b><span v-html="row.engine"></span>{{ row.title }}</b>
                      <small>{{ row.sub }}</small><span v-html="row.chips"></span>
                    </span>
                    <span class="flw-pill" :style="{ background: row.bg, color: row.fg }">{{ row.stage }}</span>
                    <small>{{ row.owner }} · {{ row.silent }}</small>
                    <span class="mono flwv-cost" v-html="row.cost"></span>
                  </button>
                </section>
                <p v-if="!board.groups.length" class="flw-empty">{{ t('Nothing open on this boat.') }}</p>
              </div>
              <footer class="flwv-heading flwv-totals">
                <b>{{ tp(board.openOnBoat === 1 ? '{0} open item' : '{0} open items', board.openOnBoat) }}</b>
                <span v-html="board.totals"></span>
                <button v-if="board.stage >= 0" type="button" class="flwv-link-button" @click="filterStage(board.stage)">{{ t('Show all stages') }}</button>
              </footer>
            </template>
            <p v-else class="flw-empty">{{ t('Pick a boat, then a job.') }}</p>
          </section>
          <section class="flw-card flwv-detail" :aria-label="t('Work')">
            <FleetWorkDetail v-if="board.detail && boat" :key="board.detail.key" :item="board.detail" :boat-id="boat.id" :can="board.can" />
            <p v-else class="flw-empty">{{ t('Pick a job to see where it stands.') }}</p>
          </section>
        </div>
      </template>
    </template>
  </div>
</template>
