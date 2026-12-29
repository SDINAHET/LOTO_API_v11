#!/usr/bin/env python3
"""Offline regression tests: Docker calls are mocked; no production DB needed."""
import importlib.util
import os
from pathlib import Path
import stat
import subprocess
import tempfile
import unittest
from unittest.mock import patch

spec = importlib.util.spec_from_file_location("prepare_vps_config", Path(__file__).with_name("prepare-vps-config.py"))
mod = importlib.util.module_from_spec(spec)
spec.loader.exec_module(mod)


def result(stdout="", code=0):
    return subprocess.CompletedProcess([], code, stdout, "")


class VpsMigrationTest(unittest.TestCase):
    def setUp(self):
        self.cfg = dict(mongo_uri="mongodb://test:fake@mongodb:27017/lotodb?authSource=admin",
                        mongo_user="test", mongo_password="fake$PW", pg_url="jdbc:postgresql://postgres:5432/lotodb",
                        pg_user="postgres", pg_password="fake\\pw", pg_init_user="postgres",
                        pg_init_password="fake\\pw")

    def test_validate_without_secret_arguments(self):
        with patch.object(mod, "run", return_value=result("LOTO_COUNT=1242")) as call:
            self.assertEqual(mod.mongo_count("loto_api_prod", self.cfg["mongo_uri"]), 1242)
            args, data = call.call_args.args
            self.assertNotIn(self.cfg["mongo_uri"], args)
            self.assertEqual(data, self.cfg["mongo_uri"])
        with patch.object(mod, "run", return_value=result("1\n")) as call:
            mod.pg_check("loto_api_prod", "postgres", self.cfg["pg_password"])
            args, data = call.call_args.args
            self.assertNotIn(self.cfg["pg_password"], args)
            self.assertEqual(data, self.cfg["pg_password"] + "\n")

    def test_auth_failures(self):
        with patch.object(mod, "run", return_value=result(code=1)):
            with self.assertRaises(ValueError):
                mod.mongo_count("loto_api_prod", self.cfg["mongo_uri"])
            with self.assertRaises(ValueError):
                mod.pg_check("loto_api_prod", "postgres", self.cfg["pg_password"])

    def test_private_properties_no_overwrite(self):
        with tempfile.TemporaryDirectory() as tmp:
            target = Path(tmp) / ".vps"
            jwt = "synthetic-jwt-key-for-tests-only-123"
            mod.write_config(target, self.cfg, jwt)
            self.assertEqual(stat.S_IMODE(target.stat().st_mode), 0o700)
            for path in target.iterdir():
                self.assertEqual(stat.S_IMODE(path.stat().st_mode), 0o600)
            properties = (target / "application-vps.properties").read_text()
            self.assertIn("app.jwtSecret=" + jwt, properties)
            self.assertIn("spring.datasource.password=fake\\\\pw", properties)
            self.assertIn("MONGO_INITDB_ROOT_PASSWORD=fake$PW", (target / "mongodb.conf").read_text())
            with self.assertRaises(ValueError):
                mod.write_config(target, self.cfg, jwt)

    def test_legacy_config_maps_backend_and_init_credentials(self):
        fixture = {"services": {
            "backend": {"environment": {"SPRING_DATA_MONGODB_URI": self.cfg["mongo_uri"],
                       "SPRING_DATASOURCE_URL": self.cfg["pg_url"], "SPRING_DATASOURCE_USERNAME": self.cfg["pg_user"],
                       "SPRING_DATASOURCE_PASSWORD": self.cfg["pg_password"]}},
            "mongodb": {"environment": {"MONGO_INITDB_ROOT_USERNAME": self.cfg["mongo_user"],
                        "MONGO_INITDB_ROOT_PASSWORD": self.cfg["mongo_password"]}},
            "postgres": {"environment": {"POSTGRES_USER": self.cfg["pg_init_user"], "POSTGRES_PASSWORD": self.cfg["pg_init_password"]}},
        }}
        with patch.object(mod, "compose_config", return_value=fixture):
            self.assertEqual(mod.load_legacy(Path("legacy.yml")), self.cfg)


if __name__ == "__main__":
    unittest.main()
