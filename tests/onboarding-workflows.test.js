const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const { env, load } = require('./_audit-harness');

test('评分方式引导提供单评和双评两张卡片', () => {
    const fixture = env();
    const { sb } = fixture;
    sb.GM_getValue = (_key, fallback) => fallback;
    sb.ensureModalStyles = () => {};
    load(fixture, 'src/core/ui-settings.js');

    sb.showOnboardingDialog(true, 'new-question');
    const dialog = sb.getUIRoot().children[0];
    dialog.querySelector('#ob-preset-name').value = '语文练习';
    dialog.querySelector('#ob-next').onclick();

    const body = dialog.innerHTML.match(/class="ai-modal-body"[^>]*>([\s\S]*?)<div class="ai-modal-footer"/)[1];
    assert.deepEqual([...body.matchAll(/name="ob-workflow" value="([^"]+)"/g)].map(match => match[1]), ['fast', 'dual']);
    const copy = body.replace(/<[^>]+>/g, '').trim().replace(/\s+/g, ' ');
    assert.equal(copy, '单评模式 推荐 单个 AI 评分，速度快、费用低，适合大多数日常题型。 双评模式 两个 AI 独立评分，分差较大时自动仲裁复核，适合分值高或较复杂的题目。');
});

test('已配置 OpenAI兼容 供应商密钥时不弹出 5plus1 首次引导，且不覆盖活跃供应商', () => {
    const fixture = env();
    const { sb } = fixture;
    const store = { 'ai-grading-show-onboarding': true };
    sb.GM_getValue = (key, fallback) => (key in store ? store[key] : fallback);
    sb.GM_setValue = (key, value) => { store[key] = value; };
    sb.ensureModalStyles = () => {};
    sb.SCRIPT_CONFIG = { DEFAULT_ENDPOINT: 'https://api.ai.five-plus-one.com/v1/chat/completions', DEFAULT_MODEL: 'aimarker-fast' };
    load(fixture, 'src/core/ai-engine.js');
    load(fixture, 'src/core/ui-settings.js');

    const pm = vm.runInContext('ProviderManager', sb);
    assert.equal(pm.hasAnyApiKey(), false);
    pm.data.providers['OpenAI兼容'].apiKey = 'sk-compat-only';
    pm.data.activeProvider = 'OpenAI兼容';
    assert.equal(pm.hasApiKey('5plus1官方'), false);
    assert.equal(pm.hasApiKey('OpenAI兼容'), true);
    assert.equal(pm.hasAnyApiKey(), true);

    sb.showOnboardingDialog(false, 'first-launch');
    assert.equal(sb.getUIRoot().children.length, 0);
});
