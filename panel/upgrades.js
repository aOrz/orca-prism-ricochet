// Prism Ricochet - Starter Prism Cores & Roguelike Upgrade Catalog
import { ARCHETYPES } from "./constants.js";
export const PRISM_CORES = [
    {
        id: 'scatter',
        nameKey: 'core.scatter.name',
        taglineKey: 'core.scatter.tagline',
        descriptionKey: 'core.scatter.desc',
        archetype: 'split',
        color: '#38bdf8',
        startingBalls: 9,
        startingDamage: 1,
        startingShields: 0,
        startingRelics: { cascade_echo: 1 }
    },
    {
        id: 'beam',
        nameKey: 'core.beam.name',
        taglineKey: 'core.beam.tagline',
        descriptionKey: 'core.beam.desc',
        archetype: 'laser',
        color: '#f472b6',
        startingBalls: 5,
        startingDamage: 2,
        startingShields: 0,
        startingRelics: { first_laser: 1 }
    },
    {
        id: 'nova',
        nameKey: 'core.nova.name',
        taglineKey: 'core.nova.tagline',
        descriptionKey: 'core.nova.desc',
        archetype: 'blast',
        color: '#fb923c',
        startingBalls: 6,
        startingDamage: 1,
        startingShields: 1,
        startingRelics: { nova_shatter: 1 }
    }
];
export const UPGRADE_CATALOG = [
    // --- SPLIT ARCHETYPE ---
    {
        id: 'prism_split',
        nameKey: 'upgrade.prism_split.name',
        summaryKey: 'upgrade.prism_split.desc',
        archetype: 'split',
        maxStacks: 4,
        weight: 10,
        icon: 'split'
    },
    {
        id: 'diamond_amplify',
        nameKey: 'upgrade.diamond_amplify.name',
        summaryKey: 'upgrade.diamond_amplify.desc',
        archetype: 'split',
        maxStacks: 3,
        weight: 8,
        icon: 'diamond'
    },
    {
        id: 'cascade_echo',
        nameKey: 'upgrade.cascade_echo.name',
        summaryKey: 'upgrade.cascade_echo.desc',
        archetype: 'split',
        maxStacks: 3,
        weight: 9,
        icon: 'echo'
    },
    // --- LASER ARCHETYPE ---
    {
        id: 'first_laser',
        nameKey: 'upgrade.first_laser.name',
        summaryKey: 'upgrade.first_laser.desc',
        archetype: 'laser',
        maxStacks: 3,
        weight: 10,
        icon: 'hlaser'
    },
    {
        id: 'vertical_pulse',
        nameKey: 'upgrade.vertical_pulse.name',
        summaryKey: 'upgrade.vertical_pulse.desc',
        archetype: 'laser',
        maxStacks: 3,
        weight: 9,
        icon: 'vlaser'
    },
    {
        id: 'laser_overcharge',
        nameKey: 'upgrade.laser_overcharge.name',
        summaryKey: 'upgrade.laser_overcharge.desc',
        archetype: 'laser',
        maxStacks: 4,
        weight: 8,
        icon: 'charge'
    },
    // --- BLAST / BURN ARCHETYPE ---
    {
        id: 'nova_shatter',
        nameKey: 'upgrade.nova_shatter.name',
        summaryKey: 'upgrade.nova_shatter.desc',
        archetype: 'blast',
        maxStacks: 4,
        weight: 10,
        icon: 'nova'
    },
    {
        id: 'thermal_burn',
        nameKey: 'upgrade.thermal_burn.name',
        summaryKey: 'upgrade.thermal_burn.desc',
        archetype: 'blast',
        maxStacks: 4,
        weight: 9,
        icon: 'burn'
    },
    {
        id: 'chain_detonate',
        nameKey: 'upgrade.chain_detonate.name',
        summaryKey: 'upgrade.chain_detonate.desc',
        archetype: 'blast',
        maxStacks: 3,
        weight: 7,
        icon: 'chain'
    },
    // --- FROST / CONTROL ARCHETYPE ---
    {
        id: 'cryo_prism',
        nameKey: 'upgrade.cryo_prism.name',
        summaryKey: 'upgrade.cryo_prism.desc',
        archetype: 'frost',
        maxStacks: 4,
        weight: 10,
        icon: 'frost'
    },
    {
        id: 'brittle_shatter',
        nameKey: 'upgrade.brittle_shatter.name',
        summaryKey: 'upgrade.brittle_shatter.desc',
        archetype: 'frost',
        maxStacks: 3,
        weight: 8,
        icon: 'brittle'
    },
    {
        id: 'gravity_well',
        nameKey: 'upgrade.gravity_well.name',
        summaryKey: 'upgrade.gravity_well.desc',
        archetype: 'frost',
        maxStacks: 2,
        weight: 7,
        icon: 'gravity'
    },
    // --- BALLISTICS / SURVIVAL ---
    {
        id: 'photon_pack',
        nameKey: 'upgrade.photon_pack.name',
        summaryKey: 'upgrade.photon_pack.desc',
        archetype: 'ballistics',
        maxStacks: 6,
        weight: 11,
        icon: 'balls'
    },
    {
        id: 'high_energy',
        nameKey: 'upgrade.high_energy.name',
        summaryKey: 'upgrade.high_energy.desc',
        archetype: 'ballistics',
        maxStacks: 6,
        weight: 11,
        icon: 'power'
    },
    {
        id: 'critical_lens',
        nameKey: 'upgrade.critical_lens.name',
        summaryKey: 'upgrade.critical_lens.desc',
        archetype: 'ballistics',
        maxStacks: 4,
        weight: 9,
        icon: 'crit'
    },
    {
        id: 'aegis_barrier',
        nameKey: 'upgrade.aegis_barrier.name',
        summaryKey: 'upgrade.aegis_barrier.desc',
        archetype: 'ballistics',
        maxStacks: 4,
        weight: 7,
        icon: 'shield'
    }
];
export const UPGRADE_BY_ID = Object.fromEntries(UPGRADE_CATALOG.map((u) => [u.id, u]));
export const CORE_BY_ID = {
    scatter: PRISM_CORES[0],
    beam: PRISM_CORES[1],
    nova: PRISM_CORES[2]
};
export function isPrismCoreId(value) {
    return value === 'scatter' || value === 'beam' || value === 'nova';
}
export function getArchetypeMeta(archetypeId) {
    return Object.values(ARCHETYPES).find((a) => a.id === archetypeId) ?? ARCHETYPES.BALLISTICS;
}
export function computeBuildStats(state) {
    const r = state.relics ?? {};
    const stacks = (id) => r[id] ?? 0;
    const baseDamage = Math.max(1, state.baseDamage);
    // Split
    const splitChance = stacks('prism_split') > 0 ? Math.min(0.65, 0.18 + (stacks('prism_split') - 1) * 0.1) : 0;
    const diamondBonusSpawns = stacks('diamond_amplify');
    const miniDamageMult = 0.65 + stacks('diamond_amplify') * 0.35;
    const echoEvery = stacks('cascade_echo') > 0 ? Math.max(6, 17 - stacks('cascade_echo') * 3) : 0;
    // Laser
    const firstLaserCount = stacks('first_laser');
    const verticalLaserEvery = stacks('vertical_pulse') > 0 ? Math.max(5, 13 - stacks('vertical_pulse') * 2) : 0;
    const laserDamageMult = 1 + stacks('laser_overcharge') * 0.65;
    const laserVulnerable = stacks('laser_overcharge') > 0;
    // Blast
    const novaDamage = stacks('nova_shatter') > 0 ? Math.round(baseDamage * (3 + (stacks('nova_shatter') - 1) * 2)) : 0;
    const burnDamage = stacks('thermal_burn') > 0
        ? Math.round(baseDamage * (2 + (stacks('thermal_burn') - 1) * 1.5))
        : 0;
    const chainDetonate = stacks('chain_detonate');
    // Frost
    const freezeChance = stacks('cryo_prism') > 0 ? Math.min(0.75, 0.24 + (stacks('cryo_prism') - 1) * 0.12) : 0;
    const brittleMult = 1 + (stacks('brittle_shatter') > 0 ? 0.6 + (stacks('brittle_shatter') - 1) * 0.45 : 0);
    const gravityEvery = stacks('gravity_well') > 0 ? (stacks('gravity_well') >= 2 ? 2 : 3) : 0;
    // Ballistics
    const critChance = stacks('critical_lens') > 0 ? Math.min(0.78, 0.22 + (stacks('critical_lens') - 1) * 0.14) : 0;
    const critMult = 2.2;
    return {
        baseDamage,
        splitChance,
        diamondBonusSpawns,
        miniDamageMult,
        echoEvery,
        firstLaserCount,
        verticalLaserEvery,
        laserDamageMult,
        laserVulnerable,
        novaDamage,
        burnDamage,
        chainDetonate,
        freezeChance,
        brittleMult,
        gravityEvery,
        critChance,
        critMult
    };
}
export function applyUpgradeToState(state, upgradeId) {
    const def = UPGRADE_BY_ID[upgradeId];
    if (!def)
        return false;
    const current = state.relics[upgradeId] ?? 0;
    if (current >= def.maxStacks)
        return false;
    state.relics[upgradeId] = current + 1;
    if (upgradeId === 'photon_pack') {
        state.ballCount += 3;
    }
    else if (upgradeId === 'high_energy') {
        state.baseDamage += 1;
    }
    else if (upgradeId === 'aegis_barrier') {
        state.shields = Math.min(3, state.shields + 1);
    }
    return true;
}
export function rollUpgradeChoices(state, randFn, count = 3) {
    const pool = UPGRADE_CATALOG.filter((u) => {
        const owned = state.relics[u.id] ?? 0;
        if (owned >= u.maxStacks)
            return false;
        if (u.id === 'aegis_barrier' && state.shields >= 3)
            return false;
        return true;
    });
    if (pool.length <= count) {
        return pool.map((u) => u.id);
    }
    const coreArchetype = CORE_BY_ID[state.coreId]?.archetype;
    const ownedArchetypes = new Set();
    for (const [id, st] of Object.entries(state.relics)) {
        const def = UPGRADE_BY_ID[id];
        if (st > 0 && def)
            ownedArchetypes.add(def.archetype);
    }
    const weighted = pool.map((u) => {
        let w = u.weight;
        if (u.archetype === coreArchetype)
            w *= 1.35;
        if (ownedArchetypes.has(u.archetype))
            w *= 1.2;
        return { id: u.id, weight: w };
    });
    const picks = [];
    for (let i = 0; i < count && weighted.length > 0; i++) {
        const total = weighted.reduce((acc, item) => acc + item.weight, 0);
        let r = randFn() * total;
        let chosenIdx = weighted.length - 1;
        for (let j = 0; j < weighted.length; j++) {
            r -= weighted[j].weight;
            if (r <= 0) {
                chosenIdx = j;
                break;
            }
        }
        picks.push(weighted[chosenIdx].id);
        weighted.splice(chosenIdx, 1);
    }
    return picks;
}
