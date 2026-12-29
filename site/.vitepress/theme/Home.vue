<script setup>
import { computed, nextTick, ref } from 'vue';
import { useData, withBase } from 'vitepress';
import text from './home-text.js';

const props = defineProps({ lang: { type: String, required: true } });
const { theme } = useData();
const t = text[props.lang];
const at = (p) => withBase(`${props.lang === 'es' ? '/' : `/${props.lang}/`}${p}`);

const commands = computed(() => [
  `claude plugin marketplace add ${theme.value.pkg.origin} --scope project`,
  `claude plugin install ${t.plugin}@agentic-testing --scope project`,
].join('\n'));

const copied = ref('');
async function copy(what) {
  try {
    await navigator.clipboard.writeText(what);
    copied.value = what;
    setTimeout(() => { if (copied.value === what) copied.value = ''; }, 1800);
  } catch { /* sin permiso para el portapapeles: el texto se puede seleccionar */ }
}

const gate = ref(1);
const tabs = ref([]);
async function move(e) {
  const n = t.gates.length;
  const to = { ArrowRight: gate.value + 1, ArrowLeft: gate.value - 1, Home: 0, End: n - 1 }[e.key];
  if (to === undefined) return;
  e.preventDefault();
  gate.value = (to + n) % n;
  await nextTick();
  tabs.value[gate.value]?.focus();
}
</script>

<template>
  <div class="home">
    <section class="hero">
      <div class="pitch">
        <h1><span v-for="line in t.title" :key="line">{{ line }} </span></h1>
        <p class="lede">{{ t.lede }}</p>
        <p class="actions">
          <a class="btn main" :href="at('guide/install')">{{ t.install }}</a>
          <a class="btn" :href="at('downloads')">{{ t.download }} {{ theme.pkg.version }}</a>
        </p>
        <div class="cmd">
          <div class="head">
            <p>{{ t.cmdTitle }}</p>
            <button type="button" @click="copy(commands)">{{ copied === commands ? t.copied : t.copy }}</button>
          </div>
          <div class="term"><pre><code>{{ commands }}</code></pre></div>
          <p class="small"><a :href="at('guide/install')">{{ t.cursor }}</a></p>
        </div>
      </div>

      <div class="gates">
        <div class="rail" role="tablist" :aria-label="t.gatesLabel" @keydown="move">
          <button
            v-for="(g, i) in t.gates" :id="`gate-${i}`" :key="g.tab" ref="tabs" type="button" role="tab"
            :aria-selected="gate === i" aria-controls="gate-panel" :tabindex="gate === i ? 0 : -1" :class="{ past: i < gate }" @click="gate = i"
          >
            <span class="dot" aria-hidden="true" />{{ g.tab }}
          </button>
        </div>
        <!-- Todos los paneles ocupan la misma celda: la altura no salta al cambiar. -->
        <div id="gate-panel" class="stack" role="tabpanel" :aria-labelledby="`gate-${gate}`">
          <article v-for="(g, i) in t.gates" :key="g.tab" class="panel" :class="{ on: gate === i }" :aria-hidden="gate !== i">
            <header><code>{{ g.agent }}</code><span>{{ t.example }}</span></header>
            <h2>{{ g.title }}</h2>
            <ul v-if="g.items" class="found"><li v-for="x in g.items" :key="x">{{ x }}</li></ul>
            <ul v-else class="rows">
              <li v-for="r in g.rows" :key="r[0]"><b>{{ r[0] }}</b><span>{{ r[1] }}</span><em :class="r[3]">{{ r[2] }}</em></li>
            </ul>
            <div class="talk">
              <p class="ask"><b>{{ t.coordinator }}</b>{{ g.ask }}</p>
              <p class="reply"><b>{{ t.you }}</b>{{ g.reply }}</p>
            </div>
          </article>
        </div>
      </div>
    </section>

    <section class="band">
      <div class="in">
        <h2>{{ t.routesTitle }}</h2>
        <p class="lede">{{ t.routesText }}</p>
        <div class="routes">
          <article v-for="r in t.routes" :key="r.name" :class="r.kind">
            <h3><code>{{ r.name }}</code></h3>
            <dl>
              <dt>{{ t.cols.when }}</dt><dd>{{ r.when }}</dd>
              <dt>{{ t.cols.who }}</dt><dd>{{ r.who }}</dd>
              <dt>{{ t.cols.left }}</dt><dd>{{ r.left }}</dd>
            </dl>
          </article>
        </div>
      </div>
    </section>

    <section class="in split">
      <div>
        <h2>{{ t.toolsTitle }}</h2>
        <p class="lede">{{ t.toolsText }}</p>
      </div>
      <dl class="tools">
        <div v-for="x in t.tools" :key="x[0]"><dt>{{ x[0] }}</dt><dd>{{ x[1] }}</dd></div>
      </dl>
    </section>

    <section class="in rules">
      <h2>{{ t.rulesTitle }}</h2>
      <ul>
        <li v-for="r in t.rules" :key="r[0]"><h3>{{ r[0] }}</h3><p>{{ r[1] }}</p></li>
      </ul>
    </section>

    <section class="band last">
      <div class="in">
        <h2>{{ t.nextTitle }}</h2>
        <div class="next">
          <div v-for="n in t.next" :key="n[0]">
            <h3>{{ n[0] }}</h3>
            <div class="term say">
              <p>{{ n[1] }}</p>
              <button type="button" @click="copy(n[1])">{{ copied === n[1] ? t.copied : t.copy }}</button>
            </div>
            <p><a :href="at(n[2])">{{ n[3] }}</a></p>
          </div>
        </div>
        <p class="map"><a class="btn" :href="withBase(`/${t.map[0]}`)" target="_self">{{ t.map[1] }}</a></p>
      </div>
    </section>
    <p class="sr" role="status">{{ copied ? t.copied : '' }}</p>
  </div>
</template>
