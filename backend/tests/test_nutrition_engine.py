from __future__ import annotations

import importlib.util
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.services.nutrition.engine import (
    AnimalProfile,
    Ingredient,
    IngredientConstraint,
    LactationStage,
    Species,
    calculate_requirements,
    evaluate_ration,
    optimize_ration,
)

HAS_PULP = importlib.util.find_spec("pulp") is not None


class TestNutritionEngine(unittest.TestCase):
    def setUp(self) -> None:
        self.dairy_cow = AnimalProfile(
            name="Vache laitière 28L",
            species=Species.DAIRY_CATTLE,
            head_count=40,
            live_weight_kg=650.0,
            activity_factor=1.10,
            parity_multiparous=True,
            milk_yield_l=28.0,
            fat_g_l=38.0,
            protein_g_l=32.0,
            lactation_stage=LactationStage.MID,
        )
        self.ingredients = [
            Ingredient("ENS_MAIS", "Ensilage de maïs", "forage", 33.0, 18.0, ufl=0.90, pdin_g=52, pdie_g=69, uel=1.00, crude_fiber_pct=19.0, ndf_pct=41.0, starch_pct=30.0, ca_g=2.2, p_g=2.0),
            Ingredient("FOIN_GRAM", "Foin de graminées", "forage", 86.0, 42.0, ufl=0.72, pdin_g=55, pdie_g=72, uel=1.05, crude_fiber_pct=31.0, ndf_pct=58.0, starch_pct=1.0, ca_g=5.5, p_g=2.5),
            Ingredient("PAILLE", "Paille de blé", "forage", 88.0, 22.0, ufl=0.42, pdin_g=22, pdie_g=44, uel=1.65, crude_fiber_pct=42.0, ndf_pct=78.0, starch_pct=1.0, ca_g=3.0, p_g=0.8),
            Ingredient("MAIS_GR", "Maïs grain", "concentrate", 86.0, 58.0, ufl=1.21, pdin_g=82, pdie_g=114, crude_fiber_pct=2.5, ndf_pct=11.0, starch_pct=72.0, ca_g=0.4, p_g=3.0),
            Ingredient("SON_BLE", "Son de blé", "byproduct", 87.0, 38.0, ufl=0.87, pdin_g=108, pdie_g=89, crude_fiber_pct=11.0, ndf_pct=45.0, starch_pct=22.0, ca_g=1.5, p_g=11.5),
            Ingredient("TT_COLZA", "Tourteau de colza", "concentrate", 89.0, 88.0, ufl=1.04, pdin_g=255, pdie_g=165, crude_fiber_pct=13.0, ndf_pct=28.0, starch_pct=2.0, ca_g=8.0, p_g=11.5),
            Ingredient("TT_SOJA", "Tourteau de soja 48", "concentrate", 88.0, 115.0, ufl=1.18, pdin_g=375, pdie_g=255, crude_fiber_pct=4.5, ndf_pct=11.0, starch_pct=2.0, ca_g=3.5, p_g=7.0),
            Ingredient("CMV_18_6", "CMV 18/6 VL", "mineral_cmv", 98.0, 180.0, ca_g=180.0, p_g=60.0),
            Ingredient("CARB_CA", "Carbonate Ca", "mineral_cmv", 99.0, 35.0, ca_g=380.0),
        ]

    def test_dairy_requirements_inra(self) -> None:
        reqs = calculate_requirements(self.dairy_cow)
        self.assertEqual(reqs.energy_unit, "UFL")
        self.assertEqual(reqs.ue_unit, "UEL")
        self.assertAlmostEqual(reqs.energy_need, 17.78, delta=0.05)
        self.assertAlmostEqual(reqs.pdi_need_g, 1816.0, delta=5.0)
        self.assertAlmostEqual(reqs.max_ue, 18.85, delta=0.05)

    def test_balanced_manual_ration_no_critical_alerts(self) -> None:
        reqs = calculate_requirements(self.dairy_cow)
        qty_as_fed = {
            "ENS_MAIS": 28.8,
            "FOIN_GRAM": 4.65,
            "PAILLE": 0.57,
            "MAIS_GR": 1.80,
            "SON_BLE": 1.38,
            "TT_COLZA": 2.25,
            "TT_SOJA": 1.14,
            "CMV_18_6": 0.20,
            "CARB_CA": 0.12,
        }
        ev = evaluate_ration(self.dairy_cow, reqs, self.ingredients, qty_as_fed)
        critical = [a for a in ev.alerts if a.level == "critical"]
        self.assertEqual(critical, [])
        self.assertGreaterEqual(ev.coverage_pct["UFL"], 100.0)
        self.assertGreaterEqual(ev.coverage_pct["PDIN"], 100.0)
        self.assertGreaterEqual(ev.coverage_pct["PDIE"], 100.0)
        self.assertGreater(ev.cost_per_head_day, 0.0)
        self.assertIsNotNone(ev.cost_per_liter_milk)
        self.assertAlmostEqual(ev.cost_per_batch_day, ev.cost_per_head_day * 40, delta=1.0)

    def test_acidosis_alert_triggered_on_high_starch(self) -> None:
        reqs = calculate_requirements(self.dairy_cow)
        ev = evaluate_ration(
            self.dairy_cow,
            reqs,
            self.ingredients,
            {"ENS_MAIS": 10.0, "MAIS_GR": 14.0},
        )
        codes = {a.code for a in ev.alerts}
        self.assertIn("ACIDOSIS_STARCH", codes)
        self.assertIn("LOW_CB_FIBER", codes)

    @unittest.skipUnless(HAS_PULP, "PuLP non installé dans cet environnement")
    def test_pulp_optimizer_finds_feasible_optimum(self) -> None:
        reqs = calculate_requirements(self.dairy_cow)
        constraints = [
            IngredientConstraint("ENS_MAIS", min_value=18.0, max_value=32.0, unit="kg_as_fed"),
            IngredientConstraint("FOIN_GRAM", min_value=2.0, max_value=6.0, unit="kg_as_fed"),
            IngredientConstraint("CMV_18_6", min_value=0.15, max_value=0.30, unit="kg_as_fed"),
        ]
        res = optimize_ration(self.dairy_cow, reqs, self.ingredients, constraints)
        self.assertTrue(res.is_optimal, msg=res.message)
        assert res.evaluation is not None
        self.assertGreaterEqual(res.evaluation.coverage_pct["UFL"], 99.9)
        self.assertLessEqual(res.evaluation.starch_pct_dm, reqs.max_starch_pct_dm + 0.1)


if __name__ == "__main__":
    unittest.main()
