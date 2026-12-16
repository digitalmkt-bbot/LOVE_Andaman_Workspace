<script setup lang="ts">
import { ref } from 'vue';
import type { WorkDetail } from './fleetWork';

const { item, boatId, can } = defineProps<{ item: WorkDetail; boatId: string; can: boolean }>();
const bridge = window.laFleetWork!;
const t = bridge.t;
const input = ref<HTMLInputElement>();
const saving = ref(false);

function action(type: string, id: string, argument = '') {
  bridge.pick(boatId, item.key);
  return bridge.action(type, id, argument);
}

async function saveNote() {
  if (saving.value || !input.value) return;
  const field = input.value;
  const draft = field.value;
  if (!draft.trim()) {
    field.focus();
    return;
  }
  saving.value = true;
  try {
    // The existing ops adapter returns the saved record (or null on refusal).
    const saved = await action('note', item.id);
    if (saved && field.value === draft) field.value = '';
  } finally {
    saving.value = false;
  }
}
</script>

<template>
  <header class="flwv-heading">
    <div class="flwv-detail-top">
      <span class="mono">{{ item.no }}</span>
      <span class="flw-pill" :style="{ background: item.bg, color: item.fg }">{{ item.stage }}</span>
      <span v-if="item.project">{{ item.project }}</span>
      <span class="flwv-tools" v-html="item.tools"></span>
    </div>
    <h2 v-html="item.titleHtml"></h2>
    <div class="flwv-meta"><span :class="{ 'flwv-no-owner': item.noOwner }">{{ item.owner }}</span>{{ item.owner && item.meta ? ' · ' : '' }}{{ item.meta }}</div>
  </header>
  <div id="flw-rp" class="flw-scroll">
    <template v-if="item.timeline.length && !item.park">
      <h3 class="flw-kick flwv-section-title">{{ t('Where it stands') }}</h3>
      <ol class="flwv-timeline">
        <li v-for="(step, index) in item.timeline" :key="step.label" class="flw-step"
          :class="step.state" :aria-current="step.state === 'now' ? 'step' : undefined">
          <div class="dot" aria-hidden="true">
            <b>{{ step.state === 'done' ? '✓' : step.state === 'done skip' ? '–' : '' }}</b><u v-if="index < item.timeline.length - 1"></u>
          </div>
          <div class="tx"><b>{{ step.label }}<i v-if="step.when">{{ step.when }}</i></b><span v-html="step.detail"></span></div>
        </li>
      </ol>
    </template>
    <section class="flw-next">
      <h3 class="flw-kick">{{ t(item.done ? 'Finished job' : 'Next step') }}</h3>
      <div v-html="item.next"></div>
      <div v-if="item.buttons.length" class="flwv-actions">
        <button v-for="button in item.buttons" :key="button.type + button.id" type="button" class="flw-btn" :class="{ pri: button.primary }"
          @click="action(button.type, button.id, button.x)" v-html="button.label"></button>
      </div>
      <form v-if="item.showNote" class="flwv-note" @submit.prevent="saveNote">
        <input id="flw-note" ref="input" type="text" :aria-label="t('Add a note: what moved today')" :placeholder="t('Add a note: what moved today')">
        <button type="button" class="flw-btn" data-action="notephoto" :aria-label="t('Add a photo with this note')" :title="t('Add a photo with this note')"
          @click="action('notephoto', item.id)">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true">
            <path d="M4 6h4l2-2h4l2 2h4a2 2 0 0 1 2 2v11a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V8a2 2 0 0 1 2-2Z"/><circle cx="12" cy="13" r="3.5"/>
          </svg>
        </button>
        <button type="submit" class="flw-btn" :disabled="saving">{{ t('Add note') }}</button>
      </form>
      <div v-if="item.kind !== 'prj'" class="flwv-actions">
        <button type="button" class="flwv-link-button" @click="action('go', item.id, item.kind)">
          {{ t(item.kind === 'inc' ? 'Open the full report page' : 'Open the full job page') }}
        </button>
        <small v-if="!can && !item.done">{{ t('view only') }}</small>
      </div>
    </section>
    <div class="flwv-photos" v-html="item.photos"></div>
    <template v-if="item.links">
      <h3 class="flw-kick flwv-section-title">{{ t('Everything linked to this') }}</h3>
      <div class="flwv-links" v-html="item.links"></div>
    </template>
  </div>
</template>
