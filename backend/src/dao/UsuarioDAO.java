package dao;

import db.Conexao;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.HexFormat;

/**
 * Acesso à tabela {@code usuarios} para cadastro e autenticação de contas.
 */
public class UsuarioDAO {

    /**
     * Cadastra um novo usuário com senha em hash SHA-256 e retorna o ID gerado.
     */
    public int cadastrar(String nome, String senha) throws SQLException {
        String sql = "INSERT INTO usuarios (nome, senha_hash) VALUES (?, ?) RETURNING id";

        try (Connection conn = Conexao.conectar();
             PreparedStatement ps = conn.prepareStatement(sql)) {

            ps.setString(1, nome);
            ps.setString(2, gerarHash(senha));

            try (ResultSet rs = ps.executeQuery()) {
                rs.next();
                return rs.getInt("id");
            }
        }
    }

    /**
     * Valida usuário e senha comparando o hash salvo no banco.
     * Retorna o ID do usuário ou {@code -1} se as credenciais forem inválidas.
     */
    public int entrar(String nome, String senha) throws SQLException {
        String sql = "SELECT id, senha_hash FROM usuarios WHERE nome = ?";

        try (Connection conn = Conexao.conectar();
             PreparedStatement ps = conn.prepareStatement(sql)) {

            ps.setString(1, nome);

            try (ResultSet rs = ps.executeQuery()) {
                if (!rs.next()) {
                    return -1; // Usuário não encontrado.
                }

                String hashSalvo = rs.getString("senha_hash");
                if (!hashSalvo.equals(gerarHash(senha))) {
                    return -1; // Senha incorreta.
                }

                return rs.getInt("id");
            }
        }
    }

    // Gera hash SHA-256 em hexadecimal para nunca salvar a senha em texto puro no banco.
    private String gerarHash(String senha) {
        try {
            MessageDigest md = MessageDigest.getInstance("SHA-256");
            byte[] bytes = md.digest(senha.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(bytes);
        } catch (Exception e) {
            throw new RuntimeException("Erro ao gerar hash da senha", e);
        }
    }
}