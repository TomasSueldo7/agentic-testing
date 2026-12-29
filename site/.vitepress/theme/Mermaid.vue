<script setup>
import { onMounted, ref, useId, watch } from 'vue';
import { useData } from 'vitepress';

const props = defineProps({ code: { type: String, required: true } });
const { isDark, lang } = useData();
const id = `m${useId().replace(/\W/g, '')}`;
const source = decodeURIComponent(props.code);
const text = lang.value === 'es' ? { name: 'Diagrama', open: 'Ampliar', close: 'Cerrar' } : { name: 'Diagram', open: 'Enlarge', close: 'Close' };
const svg = ref('');
const failed = ref(false);
const big = ref(null);
let turn = 0;

const light = { primaryColor: '#e6f4fc', primaryBorderColor: '#4fb3e8', primaryTextColor: '#10223a', lineColor: '#4b5d73', tertiaryColor: '#f3f9fd', noteBkgColor: '#fff0e4', noteBorderColor: '#ff7a1a', noteTextColor: '#10223a', edgeLabelBackground: '#ffffff' };
const dark = { primaryColor: '#122640', primaryBorderColor: '#3d86b5', primaryTextColor: '#e8f1fa', lineColor: '#9fb2c7', tertiaryColor: '#10213a', noteBkgColor: '#3a2414', noteBorderColor: '#ff7a1a', noteTextColor: '#ffe3cc', edgeLabelBackground: '#0b1726' };

async function draw() {
  const mine = ++turn;
  try {
    const { default: mermaid } = await import('mermaid');
    mermaid.initialize({
      startOnLoad: false, securityLevel: 'strict', theme: 'base', fontFamily: 'Inter, system-ui, sans-serif',
      flowchart: { nodeSpacing: 22, rankSpacing: 34, padding: 10, wrappingWidth: 170 },
      sequence: { wrap: true, width: 132, actorMargin: 18, messageMargin: 28, mirrorActors: false },
      themeVariables: { darkMode: isDark.value, fontSize: '16px', ...(isDark.value ? dark : light) },
    });
    const r = await mermaid.render(`${id}-${mine}`, source);
    if (mine === turn) svg.value = r.svg;
  } catch (e) {
    console.error(e);
    failed.value = true;
  }
}
onMounted(draw);
watch(isDark, draw);
</script>

<template>
  <pre v-if="failed" class="diagram-source"><code>{{ source }}</code></pre>
  <figure v-else class="diagram">
    <button type="button" :disabled="!svg" @click="big.showModal()">{{ text.open }}</button>
    <div class="view" tabindex="0" role="group" :aria-label="text.name" v-html="svg" />
    <dialog ref="big" :aria-label="text.name" @click.self="big.close()">
      <button type="button" autofocus @click="big.close()">{{ text.close }}</button>
      <div class="view" tabindex="0" v-html="svg.replaceAll(id, `${id}b`)" />
    </dialog>
  </figure>
</template>
