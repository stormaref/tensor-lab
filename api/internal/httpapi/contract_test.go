package httpapi

import (
	"net/http/httptest"
	"os"
	"os/exec"
	"path/filepath"
	"testing"
)

// The same client assertions run against the Worker and the production Go router.
func TestSharedCatalogueContract(t *testing.T) {
	if os.Getenv("TENSOR_TEST_CONTRACT") != "1" {
		t.Skip("set TENSOR_TEST_CONTRACT=1 to run the shared Node.js client")
	}
	server := httptest.NewServer(newFixture(t).router)
	defer server.Close()
	client := exec.Command("node", "--input-type=module", "-e", `
		import { verifyCatalogue } from './catalogue-contract.mjs';
		await verifyCatalogue((path, options) => fetch(new URL(path, process.env.TEST_URL), options), process.env.TEST_TOKEN);
	`)
	client.Dir = filepath.Join("..", "..", "..", "webapp", "test")
	client.Env = append(os.Environ(), "TEST_URL="+server.URL, "TEST_TOKEN="+testKey)
	if output, err := client.CombinedOutput(); err != nil {
		t.Fatalf("catalogue contract: %v\n%s", err, output)
	}
}
