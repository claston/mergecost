package config

import (
	"os"
	"path/filepath"

	"gopkg.in/yaml.v3"
)

type Config struct {
	DeveloperID string `yaml:"developer_id"`
	Codex       struct {
		SessionsPath string `yaml:"sessions_path"`
	} `yaml:"codex"`
	Scan struct {
		IntervalSeconds int `yaml:"interval_seconds"`
	} `yaml:"scan"`
	Server struct {
		Host string `yaml:"host"`
		Port int    `yaml:"port"`
	} `yaml:"server"`
	Privacy struct {
		MetadataOnly bool `yaml:"metadata_only"`
	} `yaml:"privacy"`
	DatabasePath string `yaml:"database_path"`
}

func Default() Config {
	home, _ := os.UserHomeDir()
	cfg := Config{
		DeveloperID: "unknown",
		DatabasePath: filepath.Join(home, ".mergecost", "mergecost.db"),
	}
	cfg.Codex.SessionsPath = filepath.Join(home, ".codex", "sessions")
	cfg.Scan.IntervalSeconds = 300
	cfg.Server.Host = "127.0.0.1"
	cfg.Server.Port = 4137
	cfg.Privacy.MetadataOnly = true
	return cfg
}

func DefaultConfigPath() string {
	home, _ := os.UserHomeDir()
	return filepath.Join(home, ".mergecost", "config.yaml")
}

func Load(path string) (Config, error) {
	cfg := Default()
	b, err := os.ReadFile(path)
	if err != nil {
		return cfg, nil
	}
	if err := yaml.Unmarshal(b, &cfg); err != nil {
		return cfg, err
	}
	return cfg, nil
}

