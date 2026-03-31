"""Tests for the email digest feature - GET/PUT config, history endpoint"""
import pytest
import requests
import os

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')


class TestDigestConfig:
    def test_get_digest_config(self):
        r = requests.get(f"{BASE_URL}/api/digest/config")
        assert r.status_code == 200
        data = r.json()
        assert "email" in data
        assert "hour" in data
        assert "minute" in data
        assert "enabled" in data
        print(f"Digest config: {data}")

    def test_put_digest_config(self):
        payload = {
            "email": "sebgaudy@gmail.com",
            "hour": 7,
            "minute": 0,
            "enabled": False,
            "sources": ["hackernews", "reddit", "arxiv"],
            "mode": "scraping",
            "query": "",
        }
        r = requests.put(f"{BASE_URL}/api/digest/config", json=payload)
        assert r.status_code == 200
        assert r.json().get("success") is True

    def test_config_persists(self):
        # PUT then GET
        payload = {"email": "sebgaudy@gmail.com", "hour": 7, "minute": 0, "enabled": False}
        requests.put(f"{BASE_URL}/api/digest/config", json=payload)
        r = requests.get(f"{BASE_URL}/api/digest/config")
        data = r.json()
        assert data["email"] == "sebgaudy@gmail.com"
        assert data["hour"] == 7
        assert data["minute"] == 0

    def test_get_digest_history(self):
        r = requests.get(f"{BASE_URL}/api/digest/history")
        assert r.status_code == 200
        assert isinstance(r.json(), list)
        print(f"History count: {len(r.json())}")
