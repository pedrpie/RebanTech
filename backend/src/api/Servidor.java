package api;

import com.google.gson.Gson;
import com.google.gson.GsonBuilder;
import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpServer;
import dao.*;

import java.io.IOException;
import java.net.InetSocketAddress;
import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.sql.SQLException;
import java.util.LinkedHashMap;
import java.util.Map;

/**
 * Servidor HTTP leve usando {@link HttpServer} nativo do Java 21.
 * Expoe as rotas da API {@code /api/*} ligadas aos DAOs do Neon DB e entrega
 * os arquivos estáticos da pasta {@code frontend/}.
 */
public class Servidor {

    // serializeNulls() garante que campos opcionais nulos apareçam no JSON como null.
    private static final Gson gson = new GsonBuilder().serializeNulls().create();

    private static final UsuarioDAO usuarioDao = new UsuarioDAO();
    private static final AnimalDAO animalDao = new AnimalDAO();
    private static final VacinaDAO vacinaDao = new VacinaDAO();
    private static final DoencaDAO doencaDao = new DoencaDAO();
    private static final MedicamentoDAO medicamentoDao = new MedicamentoDAO();
    private static final ConsultaDAO consultaDao = new ConsultaDAO();
    private static final PesagemDAO pesagemDao = new PesagemDAO();

    public static void main(String[] args) throws IOException {
        // No Render a porta vem pela variável PORT; localmente usa 8080 como padrão.
        String portaEnv = System.getenv("PORT");
        int porta = (portaEnv != null && !portaEnv.isBlank()) ? Integer.parseInt(portaEnv) : 8080;
        HttpServer server = HttpServer.create(new InetSocketAddress(porta), 0);

        // --- Rotas de autenticação ---
        server.createContext("/api/cadastro", ex -> tratar(ex, () -> {
            exigirMetodo(ex, "POST");
            Map<?, ?> body = lerJson(ex);
            String nome = str(body, "nome");
            String senha = str(body, "senha");
            int id = usuarioDao.cadastrar(nome, senha);
            enviarJson(ex, 201, Map.of("id", id, "nome", nome));
        }));

        server.createContext("/api/login", ex -> tratar(ex, () -> {
            exigirMetodo(ex, "POST");
            Map<?, ?> body = lerJson(ex);
            String nome = str(body, "nome");
            String senha = str(body, "senha");
            int id = usuarioDao.entrar(nome, senha);
            if (id == -1) {
                enviarJson(ex, 401, Map.of("erro", "Usuário ou senha incorretos."));
                return;
            }
            enviarJson(ex, 200, Map.of("id", id, "nome", nome));
        }));

        // --- Rota que carrega todas as listas do usuário de uma vez ---
        server.createContext("/api/dados", ex -> tratar(ex, () -> {
            exigirMetodo(ex, "GET");
            int usuarioId = Integer.parseInt(param(ex, "usuarioId"));
            Map<String, Object> tudo = new LinkedHashMap<>();
            tudo.put("animais", animalDao.listar(usuarioId));
            tudo.put("vacinas", vacinaDao.listar(usuarioId));
            tudo.put("doencas", doencaDao.listar(usuarioId));
            tudo.put("medicamentos", medicamentoDao.listar(usuarioId));
            tudo.put("consultas", consultaDao.listar(usuarioId));
            tudo.put("pesos", pesagemDao.listar(usuarioId));
            enviarJson(ex, 200, tudo);
        }));

        // --- Rotas de cadastro (POST) e remoção (DELETE) ---
        server.createContext("/api/animais", ex -> tratar(ex, () -> {
            if (eMetodo(ex, "POST")) {
                Map<?, ?> b = lerJson(ex);
                int id = animalDao.cadastrar(
                        numInt(b, "usuarioId"), str(b, "nome"), str(b, "ident"),
                        str(b, "tipo"), str(b, "sexo"), str(b, "nasc"));
                enviarJson(ex, 201, Map.of("id", id));
            } else if (eMetodo(ex, "DELETE")) {
                boolean ok = animalDao.remover(
                        Integer.parseInt(param(ex, "id")),
                        Integer.parseInt(param(ex, "usuarioId")));
                enviarJson(ex, 200, Map.of("ok", ok));
            }
        }));

        server.createContext("/api/vacinas", ex -> tratar(ex, () -> {
            if (eMetodo(ex, "POST")) {
                Map<?, ?> b = lerJson(ex);
                int id = vacinaDao.cadastrar(
                        numInt(b, "animalId"), str(b, "nome"), str(b, "data"),
                        str(b, "dose"), str(b, "lote"), str(b, "proxima"),
                        str(b, "responsavel"), str(b, "observacoes"));
                enviarJson(ex, 201, Map.of("id", id));
            } else if (eMetodo(ex, "DELETE")) {
                boolean ok = vacinaDao.remover(
                        Integer.parseInt(param(ex, "id")),
                        Integer.parseInt(param(ex, "usuarioId")));
                enviarJson(ex, 200, Map.of("ok", ok));
            }
        }));

        server.createContext("/api/doencas", ex -> tratar(ex, () -> {
            if (eMetodo(ex, "POST")) {
                Map<?, ?> b = lerJson(ex);
                int id = doencaDao.cadastrar(
                        numInt(b, "animalId"), str(b, "nome"), str(b, "data"),
                        str(b, "gravidade"), str(b, "sintomas"), str(b, "diagnostico"),
                        str(b, "situacao"), str(b, "recuperacao"),
                        str(b, "tratamento"), str(b, "responsavel"));
                enviarJson(ex, 201, Map.of("id", id));
            } else if (eMetodo(ex, "DELETE")) {
                boolean ok = doencaDao.remover(
                        Integer.parseInt(param(ex, "id")),
                        Integer.parseInt(param(ex, "usuarioId")));
                enviarJson(ex, 200, Map.of("ok", ok));
            }
        }));

        server.createContext("/api/medicamentos", ex -> tratar(ex, () -> {
            if (eMetodo(ex, "POST")) {
                Map<?, ?> b = lerJson(ex);
                int id = medicamentoDao.cadastrar(
                        numInt(b, "animalId"), str(b, "nome"), str(b, "finalidade"),
                        str(b, "dose"), str(b, "via"), str(b, "frequencia"),
                        str(b, "inicio"), str(b, "fim"),
                        numInt(b, "carenciaCarne"), numInt(b, "carenciaLeite"),
                        str(b, "veterinario"), str(b, "responsavel"), str(b, "observacoes"));
                enviarJson(ex, 201, Map.of("id", id));
            } else if (eMetodo(ex, "DELETE")) {
                boolean ok = medicamentoDao.remover(
                        Integer.parseInt(param(ex, "id")),
                        Integer.parseInt(param(ex, "usuarioId")));
                enviarJson(ex, 200, Map.of("ok", ok));
            }
        }));

        server.createContext("/api/consultas", ex -> tratar(ex, () -> {
            if (eMetodo(ex, "POST")) {
                Map<?, ?> b = lerJson(ex);
                int id = consultaDao.cadastrar(
                        numInt(b, "animalId"), str(b, "veterinario"), str(b, "crmv"),
                        str(b, "data"), str(b, "motivo"), str(b, "tipo"),
                        numDouble(b, "peso"), numDouble(b, "temperatura"),
                        str(b, "avaliacao"), str(b, "diagnostico"), str(b, "prescricao"),
                        str(b, "recomendacoes"), str(b, "retorno"), str(b, "observacoes"));
                enviarJson(ex, 201, Map.of("id", id));
            } else if (eMetodo(ex, "DELETE")) {
                boolean ok = consultaDao.remover(
                        Integer.parseInt(param(ex, "id")),
                        Integer.parseInt(param(ex, "usuarioId")));
                enviarJson(ex, 200, Map.of("ok", ok));
            }
        }));

        server.createContext("/api/pesos", ex -> tratar(ex, () -> {
            if (eMetodo(ex, "POST")) {
                Map<?, ?> b = lerJson(ex);
                int id = pesagemDao.cadastrar(
                        numInt(b, "animalId"), str(b, "data"),
                        numDouble(b, "peso"), str(b, "observacoes"));
                enviarJson(ex, 201, Map.of("id", id));
            } else if (eMetodo(ex, "DELETE")) {
                boolean ok = pesagemDao.remover(
                        Integer.parseInt(param(ex, "id")),
                        Integer.parseInt(param(ex, "usuarioId")));
                enviarJson(ex, 200, Map.of("ok", ok));
            }
        }));

        // --- Entrega o site (arquivos HTML/CSS/JS da pasta frontend/) ---
        server.createContext("/", Servidor::servirFrontend);

        server.start();
        System.out.println("Servidor RebanTech rodando na porta: " + porta);
    }

    // ---------- Funções auxiliares do servidor ----------

    @FunctionalInterface
    interface Acao {
        void executar() throws Exception;
    }

    // Envolve cada rota com CORS, tratamento de OPTIONS e conversão de erros para JSON.
    private static void tratar(HttpExchange ex, Acao acao) throws IOException {
        adicionarCors(ex);
        if ("OPTIONS".equalsIgnoreCase(ex.getRequestMethod())) {
            ex.sendResponseHeaders(204, -1);
            ex.close();
            return;
        }
        try {
            acao.executar();
        } catch (SQLException e) {
            // SQLState 23505 indica violação de chave única (ex.: usuário, brinco ou pesagem duplicada).
            if ("23505".equals(e.getSQLState())) {
                enviarJson(ex, 409, Map.of("erro", "Registro duplicado no banco de dados."));
            } else {
                e.printStackTrace();
                enviarJson(ex, 500, Map.of("erro", "Erro no banco: " + e.getMessage()));
            }
        } catch (Exception e) {
            e.printStackTrace();
            enviarJson(ex, 400, Map.of("erro", e.getMessage()));
        }
    }

    // Localiza a pasta frontend/ (rodando de backend/ ou da raiz) e envia o arquivo pedido.
    private static void servirFrontend(HttpExchange ex) throws IOException {
        Path pasta = Files.exists(Path.of("../frontend"))
                ? Path.of("../frontend").toAbsolutePath().normalize()
                : Path.of("frontend").toAbsolutePath().normalize();

        String rota = ex.getRequestURI().getPath();
        if ("/".equals(rota)) rota = "/index.html";

        // Garante que o caminho resolvido não saia de dentro da pasta frontend/.
        Path arquivo = pasta.resolve(rota.substring(1)).normalize();
        if (!arquivo.startsWith(pasta) || !Files.exists(arquivo) || Files.isDirectory(arquivo)) {
            byte[] msg = "404 - Não encontrado".getBytes(StandardCharsets.UTF_8);
            ex.sendResponseHeaders(404, msg.length);
            ex.getResponseBody().write(msg);
            ex.close();
            return;
        }

        String nome = arquivo.getFileName().toString();
        String tipo = nome.endsWith(".html") ? "text/html; charset=utf-8"
                : nome.endsWith(".css") ? "text/css; charset=utf-8"
                : nome.endsWith(".js") ? "application/javascript; charset=utf-8"
                : "application/octet-stream";

        byte[] bytes = Files.readAllBytes(arquivo);
        ex.getResponseHeaders().set("Content-Type", tipo);
        ex.sendResponseHeaders(200, bytes.length);
        ex.getResponseBody().write(bytes);
        ex.close();
    }

    private static void adicionarCors(HttpExchange ex) {
        ex.getResponseHeaders().set("Access-Control-Allow-Origin", "*");
        ex.getResponseHeaders().set("Access-Control-Allow-Methods", "GET, POST, DELETE, OPTIONS");
        ex.getResponseHeaders().set("Access-Control-Allow-Headers", "Content-Type");
    }

    private static void exigirMetodo(HttpExchange ex, String metodo) {
        if (!metodo.equalsIgnoreCase(ex.getRequestMethod())) {
            throw new IllegalArgumentException("Método não permitido");
        }
    }

    private static boolean eMetodo(HttpExchange ex, String metodo) {
        return metodo.equalsIgnoreCase(ex.getRequestMethod());
    }

    private static Map<?, ?> lerJson(HttpExchange ex) throws IOException {
        String corpo = new String(ex.getRequestBody().readAllBytes(), StandardCharsets.UTF_8);
        return gson.fromJson(corpo, Map.class);
    }

    private static void enviarJson(HttpExchange ex, int status, Object dados) throws IOException {
        byte[] bytes = gson.toJson(dados).getBytes(StandardCharsets.UTF_8);
        ex.getResponseHeaders().set("Content-Type", "application/json; charset=utf-8");
        ex.sendResponseHeaders(status, bytes.length);
        ex.getResponseBody().write(bytes);
        ex.close();
    }

    // Lê um parâmetro da query string da URL (ex.: ?id=3&usuarioId=1).
    private static String param(HttpExchange ex, String chave) {
        String query = ex.getRequestURI().getRawQuery();
        if (query == null) return "";
        for (String par : query.split("&")) {
            String[] kv = par.split("=", 2);
            if (kv.length == 2 && kv[0].equals(chave)) {
                return URLDecoder.decode(kv[1], StandardCharsets.UTF_8);
            }
        }
        return "";
    }

    private static String str(Map<?, ?> m, String k) {
        Object v = m.get(k);
        return v == null ? null : v.toString();
    }

    // Gson desserializa números genéricos como Double; converte com segurança para Integer.
    private static Integer numInt(Map<?, ?> m, String k) {
        Object v = m.get(k);
        if (v == null || v.toString().isBlank()) return null;
        return v instanceof Number n ? n.intValue() : Integer.parseInt(v.toString());
    }

    private static Double numDouble(Map<?, ?> m, String k) {
        Object v = m.get(k);
        if (v == null || v.toString().isBlank()) return null;
        return v instanceof Number n ? n.doubleValue() : Double.parseDouble(v.toString());
    }
}