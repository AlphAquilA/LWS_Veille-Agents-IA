"""Tests for new features: keywords, saved-searches, favorites"""
import pytest
import requests
import os

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')

class TestKeywords:
    """Custom keywords CRUD"""
    created_id = None

    def test_get_keywords(self):
        r = requests.get(f"{BASE_URL}/api/keywords")
        assert r.status_code == 200
        assert isinstance(r.json(), list)

    def test_add_keyword(self):
        r = requests.post(f"{BASE_URL}/api/keywords", json={"keyword": "TEST_agent_monitoring"})
        assert r.status_code == 200
        data = r.json()
        assert data["keyword"] == "TEST_agent_monitoring"
        assert "id" in data
        TestKeywords.created_id = data["id"]

    def test_add_keyword_empty(self):
        r = requests.post(f"{BASE_URL}/api/keywords", json={"keyword": ""})
        assert r.status_code == 400

    def test_delete_keyword(self):
        if not TestKeywords.created_id:
            pytest.skip("No keyword to delete")
        r = requests.delete(f"{BASE_URL}/api/keywords/{TestKeywords.created_id}")
        assert r.status_code == 200
        assert r.json()["success"] is True

    def test_get_keywords_after_delete(self):
        r = requests.get(f"{BASE_URL}/api/keywords")
        assert r.status_code == 200
        ids = [k["id"] for k in r.json()]
        assert TestKeywords.created_id not in ids


class TestSavedSearches:
    """Saved searches CRUD"""
    created_id = None

    def test_get_saved_searches(self):
        r = requests.get(f"{BASE_URL}/api/saved-searches")
        assert r.status_code == 200
        assert isinstance(r.json(), list)

    def test_save_search(self):
        payload = {"name": "TEST_AI Agents Search", "query": "agent", "keywords": ["agent"], "sources": ["hackernews"]}
        r = requests.post(f"{BASE_URL}/api/saved-searches", json=payload)
        assert r.status_code == 200
        data = r.json()
        assert data["name"] == "TEST_AI Agents Search"
        assert "id" in data
        TestSavedSearches.created_id = data["id"]

    def test_get_saved_searches_includes_new(self):
        r = requests.get(f"{BASE_URL}/api/saved-searches")
        assert r.status_code == 200
        ids = [s["id"] for s in r.json()]
        assert TestSavedSearches.created_id in ids

    def test_delete_saved_search(self):
        if not TestSavedSearches.created_id:
            pytest.skip("No saved search to delete")
        r = requests.delete(f"{BASE_URL}/api/saved-searches/{TestSavedSearches.created_id}")
        assert r.status_code == 200
        assert r.json()["success"] is True


class TestFavorites:
    """Favorites CRUD"""
    created_id = None

    def test_get_favorites(self):
        r = requests.get(f"{BASE_URL}/api/favorites")
        assert r.status_code == 200
        assert isinstance(r.json(), list)

    def test_add_favorite(self):
        payload = {
            "title": "TEST_LangGraph Multi-Agent Framework",
            "url": "https://test.example.com/langgraph",
            "source": "hackernews",
            "note": ""
        }
        r = requests.post(f"{BASE_URL}/api/favorites", json=payload)
        assert r.status_code == 200
        data = r.json()
        assert data["title"] == "TEST_LangGraph Multi-Agent Framework"
        assert "id" in data
        TestFavorites.created_id = data["id"]

    def test_update_favorite_note(self):
        if not TestFavorites.created_id:
            pytest.skip("No favorite to update")
        r = requests.put(f"{BASE_URL}/api/favorites/{TestFavorites.created_id}", json={"note": "Very interesting!"})
        assert r.status_code == 200
        assert r.json()["success"] is True

    def test_get_favorites_includes_new(self):
        r = requests.get(f"{BASE_URL}/api/favorites")
        assert r.status_code == 200
        ids = [f["id"] for f in r.json()]
        assert TestFavorites.created_id in ids

    def test_delete_favorite(self):
        if not TestFavorites.created_id:
            pytest.skip("No favorite to delete")
        r = requests.delete(f"{BASE_URL}/api/favorites/{TestFavorites.created_id}")
        assert r.status_code == 200
        assert r.json()["success"] is True
