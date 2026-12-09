package dao;

import db.Conexao;
import java.sql.Connection;
import java.sql.Date;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Types;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * Acesso à tabela {@code animais} (cadastro, listagem por usuário e remoção).
 */
public class AnimalDAO {

    /**
     * Cadastra um animal vinculado ao {@code usuarioId} e devolve o ID gerado.
     */
    public int cadastrar(int usuarioId, String nome, String ident, String tipo, String sexo, String nasc)
            throws SQLException {

        String sql = """
                INSERT INTO animais (usuario_id, nome, identificador, tipo, sexo, data_nascimento)
                VALUES (?, ?, ?, ?, ?, ?)
                RETURNING id
                """;

        try (Connection conn = Conexao.conectar();
             PreparedStatement ps = conn.prepareStatement(sql)) {

            ps.setInt(1, usuarioId);
            ps.setString(2, nome);
            ps.setString(3, ident);
            ps.setString(4, tipo);
            ps.setString(5, sexo);

            // Data de nascimento é opcional no formulário; se vier vazia, salva NULL no Postgres.
            if (nasc == null || nasc.isBlank()) {
                ps.setNull(6, Types.DATE);
            } else {
                ps.setDate(6, Date.valueOf(nasc));
            }

            try (ResultSet rs = ps.executeQuery()) {
                rs.next();
                return rs.getInt("id");
            }
        }
    }

    /**
     * Lista todos os animais do usuário com as mesmas chaves esperadas pelo frontend em JSON.
     */
    public List<Map<String, Object>> listar(int usuarioId) throws SQLException {
        String sql = """
                SELECT id, nome, identificador, tipo, sexo, data_nascimento
                FROM animais
                WHERE usuario_id = ?
                ORDER BY id DESC
                """;

        List<Map<String, Object>> lista = new ArrayList<>();

        try (Connection conn = Conexao.conectar();
             PreparedStatement ps = conn.prepareStatement(sql)) {

            ps.setInt(1, usuarioId);

            try (ResultSet rs = ps.executeQuery()) {
                while (rs.next()) {
                    Map<String, Object> item = new LinkedHashMap<>();
                    item.put("id", rs.getInt("id"));
                    item.put("nome", rs.getString("nome"));
                    item.put("ident", rs.getString("identificador"));
                    item.put("tipo", rs.getString("tipo"));
                    item.put("sexo", rs.getString("sexo"));
                    item.put("nasc", rs.getString("data_nascimento")); // Formato ISO "YYYY-MM-DD" ou null.
                    lista.add(item);
                }
            }
        }
        return lista;
    }

    /**
     * Remove um animal garantindo pelo {@code usuario_id} que pertence ao usuário logado.
     * Os registros de saúde/pesagem vinculados são apagados em cascata pelo banco.
     */
    public boolean remover(int id, int usuarioId) throws SQLException {
        String sql = "DELETE FROM animais WHERE id = ? AND usuario_id = ?";

        try (Connection conn = Conexao.conectar();
             PreparedStatement ps = conn.prepareStatement(sql)) {

            ps.setInt(1, id);
            ps.setInt(2, usuarioId);
            return ps.executeUpdate() > 0;
        }
    }
}