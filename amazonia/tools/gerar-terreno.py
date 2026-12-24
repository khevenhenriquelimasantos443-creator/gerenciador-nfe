"""Pacote 5 (1.5.0): o terreno do mapa que vem no add-on. Troca os biomas do mundo por selva (com rios de verdade) e serra.
Vai num pack só do mapa (TERRENO/, dentro do .mcworld): quem usa o add-on em outro mundo não tem o terreno trocado.
    python3 tools/gerar-terreno.py   (depois npm run build)
"""
import json
import os
import re

R = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
# Todos os biomas da superfície do jogo, menos as selvas (que já servem) e os das cavernas.
TODOS = """beach birch_forest birch_forest_hills birch_forest_hills_mutated birch_forest_mutated cherry_grove cold_beach cold_ocean cold_taiga cold_taiga_hills cold_taiga_mutated
deep_cold_ocean deep_frozen_ocean deep_lukewarm_ocean deep_ocean deep_warm_ocean desert desert_hills desert_mutated extreme_hills extreme_hills_edge extreme_hills_mutated
extreme_hills_plus_trees extreme_hills_plus_trees_mutated flower_forest forest forest_hills frozen_ocean frozen_peaks frozen_river grove ice_mountains ice_plains ice_plains_spikes
jagged_peaks legacy_frozen_ocean lukewarm_ocean mangrove_swamp meadow mega_taiga mega_taiga_hills mesa mesa_bryce mesa_plateau mesa_plateau_mutated mesa_plateau_stone
mesa_plateau_stone_mutated mushroom_island mushroom_island_shore ocean pale_garden plains redwood_taiga_hills_mutated redwood_taiga_mutated river roofed_forest roofed_forest_mutated
savanna savanna_mutated savanna_plateau savanna_plateau_mutated snowy_slopes stone_beach stony_peaks sunflower_plains swampland swampland_mutated taiga taiga_hills taiga_mutated warm_ocean""".split()
SERRA = [b for b in TODOS if re.search(r"^extreme|peaks|slopes|^grove|meadow|^mesa|savanna|ice_mountains", b)]
MATA = [b for b in TODOS if b not in SERRA]


def w(rel, d):
    p = os.path.join(R, rel)
    os.makedirs(os.path.dirname(p), exist_ok=True)
    with open(p, "w", encoding="utf8") as f:
        json.dump(d, f, ensure_ascii=False, indent=2)
        f.write("\n")


def bioma(nome, alvos, clima, altura, meio, tags, extra=None):
    w(f"TERRENO/biomes/{nome}.biome.json", {"format_version": "1.26.30", "minecraft:biome": {"description": {"identifier": f"am:{nome}"}, "components": {
        "minecraft:climate": {"downfall": clima[1], "snow_accumulation": [0.0, 0.0], "temperature": clima[0]},
        "minecraft:overworld_height": {"noise_type": altura},
        "minecraft:surface_builder": {"builder": {"type": "minecraft:overworld", "top_material": "minecraft:grass_block", "mid_material": meio, "foundation_material": "minecraft:stone",
                                                  "sea_floor_material": "minecraft:gravel", "sea_floor_depth": 7, "sea_material": "minecraft:water"}},
        **(extra or {}),
        "minecraft:replace_biomes": {"replacements": [{"dimension": "minecraft:overworld", "targets": [f"minecraft:{b}" for b in alvos], "amount": 1.0, "noise_frequency_scale": 1.0}]},
        "minecraft:tags": {"tags": tags}}}})


def cliente(nome, nevoa, agua, musica):
    w(f"RP/biomes/{nome}.client_biome.json", {"format_version": "1.21.120", "minecraft:client_biome": {"description": {"identifier": f"am:{nome}"}, "components": {
        "minecraft:fog_appearance": {"fog_identifier": nevoa}, "minecraft:water_appearance": {"surface_color": agua}, "minecraft:biome_music": {"music_definition": musica}}}})


if __name__ == "__main__":
    bioma("jungle_mata", MATA, (0.95, 0.9), "default", "minecraft:dirt",
          ["animal", "has_structure_trail_ruins", "jungle", "monster", "overworld", "rare", "spawns_jungle_mobs", "spawns_warm_variant_farm_animals"])
    # A serra: campo no alto e paredão de arenito nas encostas.
    bioma("serra", SERRA, (0.7, 0.7), "extreme", "minecraft:sandstone", ["am_serra", "animal", "monster", "overworld"],
          {"minecraft:mountain_parameters": {"steep_material_adjustment": {"material": "minecraft:sandstone", "north_slopes": True, "east_slopes": True, "south_slopes": True, "west_slopes": True}, "top_slide": {"enabled": False}}})
    cliente("jungle_mata", "minecraft:fog_jungle", "#14A2C5", "jungle")
    cliente("serra", "minecraft:fog_default", "#3A9AB8", "meadow")
    v = json.load(open(os.path.join(R, "BP/manifest.json"), encoding="utf8"))["header"]["version"]
    w("TERRENO/manifest.json", {"format_version": 2, "header": {"name": "Amazônia: Terreno do mapa", "description": "Só para o mapa Amazônia: selva, rios e serra.",
                                                               "uuid": "0c3f3f0e-5b1b-4a53-9a55-6d6a1f0b8e21", "version": v, "min_engine_version": [1, 26, 30]},
                                "modules": [{"description": "Biomas", "type": "data", "uuid": "b7b6d0c2-7a0e-4a3c-8f0c-2f7f4a1d9e42", "version": v}]})
    print("terreno gerado:", len(MATA), "biomas viram selva;", len(SERRA), "viram serra")
