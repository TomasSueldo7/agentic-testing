import DefaultTheme from 'vitepress/theme';
import '@fontsource-variable/outfit';
import './style.css';
import Home from './Home.vue';
import Mermaid from './Mermaid.vue';

export default {
  extends: DefaultTheme,
  enhanceApp({ app }) {
    app.component('Home', Home);
    app.component('Mermaid', Mermaid);
  },
};
