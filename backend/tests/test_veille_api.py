"""Backend API tests for Veille IA Agents"""
import pytest
import requests
import os

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')


class TestCoreAPIs:
    """Core API endpoint tests"""

    def test_root_endpoint(self):
        res = requests.get(f"{BASE_URL}/api/")
        assert res.status_code == 200
        data = res.json()
        assert "message" in data
        assert "Veille IA Agents" in data["message"]
        print(f"PASS: root => {data['message']}")

    def test_get_sources(self):
        res = requests.get(f"{BASE_URL}/api/sources")
        assert res.status_code == 200
        data = res.json()
        assert "sources" in data
        assert len(data["sources"]) == 12
        print(f"PASS: sources count = {len(data['sources'])}")

    def test_get_settings(self):
        res = requests.get(f"{BASE_URL}/api/settings")
        assert res.status_code == 200
        data = res.json()
        assert "default_sources" in data
        assert "default_mode" in data
        print(f"PASS: settings => mode={data['default_mode']}")

    def test_get_history(self):
        res = requests.get(f"{BASE_URL}/api/history")
        assert res.status_code == 200
        data = res.json()
        assert isinstance(data, list)
        print(f"PASS: history count = {len(data)}")


class TestSearch:
    """Search endpoint tests"""

    def test_search_hackernews(self):
        res = requests.post(f"{BASE_URL}/api/search", json={
            "query": "AI agents",
            "keywords": ["agent", "AI"],
            "sources": ["hackernews"],
            "mode": "scraping",
            "translate": False,
            "max_results": 10,
        }, timeout=60)
        assert res.status_code == 200
        data = res.json()
        assert "results" in data
        assert "count" in data
        assert isinstance(data["results"], list)
        print(f"PASS: search hackernews => {data['count']} results")

    def test_search_arxiv(self):
        res = requests.post(f"{BASE_URL}/api/search", json={
            "query": "AI agents",
            "keywords": ["agent"],
            "sources": ["arxiv"],
            "mode": "scraping",
            "translate": False,
            "max_results": 5,
        }, timeout=60)
        assert res.status_code == 200
        data = res.json()
        assert "results" in data
        print(f"PASS: search arxiv => {data['count']} results")

    def test_search_empty_sources_returns_no_results(self):
        """Should handle empty or invalid gracefully"""
        res = requests.post(f"{BASE_URL}/api/search", json={
            "query": "test",
            "sources": [],
            "mode": "scraping",
            "translate": False,
            "max_results": 5,
        }, timeout=30)
        # Should return 200 with empty results
        assert res.status_code == 200
        data = res.json()
        assert data["count"] == 0
        print("PASS: empty sources returns 0 results")


class TestHistory:
    """History CRUD tests"""

    def test_delete_history_item(self):
        # First create via search
        res = requests.post(f"{BASE_URL}/api/search", json={
            "query": "TEST_delete",
            "sources": ["hackernews"],
            "mode": "scraping",
            "translate": False,
            "max_results": 3,
        }, timeout=60)
        assert res.status_code == 200
        search_id = res.json().get("search_id")
        assert search_id

        # Delete it
        del_res = requests.delete(f"{BASE_URL}/api/history/{search_id}")
        assert del_res.status_code == 200
        assert del_res.json()["success"] is True

        # Verify removed
        get_res = requests.get(f"{BASE_URL}/api/history/{search_id}")
        assert get_res.status_code == 404
        print(f"PASS: delete history item {search_id}")
