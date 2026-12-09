package db;

import com.zaxxer.hikari.HikariConfig;
import com.zaxxer.hikari.HikariDataSource;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.sql.Connection;
import java.sql.SQLException;

/**
 * Gerencia o pool de conexões com o PostgreSQL (Neon DB) usando HikariCP.
 */
public class Conexao {

    private static HikariDataSource pool;

    /**
     * Obtém uma conexão pronta do pool. Ao chamar {@code conn.close()}, a conexão
     * é devolvida ao pool em vez de fechar o socket SSL com o Neon DB.
     */
    public static Connection conectar() throws SQLException {
        return getPool().getConnection();
    }

    private static synchronized HikariDataSource getPool() {
        if (pool == null) {
            HikariConfig config = new HikariConfig();
            config.setJdbcUrl(pegarUrlDoBanco());
            config.setMaximumPoolSize(5);       // Limite adequado ao plano gratuito do Neon.
            config.setMinimumIdle(1);           // Mantém 1 conexão aberta para evitar novo handshake SSL.
            config.setConnectionTimeout(15000); // Aguarda até 15s caso o Neon esteja acordando do modo ocioso.
            config.setMaxLifetime(600000);      // Renova a conexão a cada 10 min antes que a rede derrube.
            pool = new HikariDataSource(config);
        }
        return pool;
    }

    private static String pegarUrlDoBanco() {
        // Em produção (Render), a URL JDBC vem direto da variável de ambiente DB_URL.
        String urlEnv = System.getenv("DB_URL");
        if (urlEnv != null && !urlEnv.isBlank()) {
            return urlEnv.trim();
        }

        // Em ambiente local, procura o .env na pasta atual (backend/) ou na raiz.
        Path caminho = Files.exists(Path.of(".env"))
                ? Path.of(".env")
                : Path.of("backend", ".env");

        if (!Files.exists(caminho)) {
            throw new RuntimeException("Arquivo .env não encontrado!");
        }

        try {
            for (String linha : Files.readAllLines(caminho)) {
                linha = linha.trim();

                // Ignora linhas vazias e comentários (#).
                if (linha.isEmpty() || linha.startsWith("#")) {
                    continue;
                }

                if (linha.startsWith("DB_URL=")) {
                    String valor = linha.substring("DB_URL=".length()).trim();

                    // Remove aspas caso o valor no .env tenha sido colado entre aspas.
                    if (valor.startsWith("\"") && valor.endsWith("\"") && valor.length() >= 2) {
                        valor = valor.substring(1, valor.length() - 1);
                    }
                    return valor;
                }
            }
        } catch (IOException e) {
            throw new RuntimeException("Erro ao ler o arquivo .env: " + e.getMessage(), e);
        }

        throw new RuntimeException("DB_URL não encontrada dentro do arquivo .env!");
    }
}