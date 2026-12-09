package dao;

import db.Conexao;
import java.sql.Connection;
import java.sql.Date;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * Acesso à tabela {@code pesagens} (controle de peso dos animais, listagem e remoção).
 */
public class PesagemDAO {

    /**
     * Registra uma pesagem em kg para o {@code animalId} e devolve o ID gerado.
     */
    public int cadastrar(int animalId, String data, double peso, String observacoes)
            throws SQLException {

        String sql = """
                INSERT INTO pesagens (animal_id, data, peso_kg, observacoes)
                VALUES (?, ?, ?, ?)
                RETURNING id
                """;

        try (Connection conn = Conexao.conectar();
             PreparedStatement ps = conn.prepareStatement(sql)) {

            ps.setInt(1, animalId);
            ps.setDate(2, Date.valueOf(data));
            ps.setDouble(3, peso);
            ps.setString(4, (observacoes == null || observacoes.isBlank()) ? null : observacoes.trim());

            try (ResultSet rs = ps.executeQuery()) {
                rs.next();
                return rs.getInt("id");
            }
        }
    }

    /**
     * Lista todas as pesagens dos animais pertencentes ao {@code usuarioId}.
     */
    public List<Map<String, Object>> listar(int usuarioId) throws SQLException {
        String sql = """
                SELECT p.id, p.animal_id, p.data, p.peso_kg, p.observacoes
                FROM pesagens p
                JOIN animais a ON a.id = p.animal_id
                WHERE a.usuario_id = ?
                ORDER BY p.id DESC
                """;

        List<Map<String, Object>> lista = new ArrayList<>();

        try (Connection conn = Conexao.conectar();
             PreparedStatement ps = conn.prepareStatement(sql)) {

            ps.setInt(1, usuarioId);

            try (ResultSet rs = ps.executeQuery()) {
                while (rs.next()) {
                    Map<String, Object> item = new LinkedHashMap<>();
                    item.put("id", rs.getInt("id"));
                    item.put("animalId", rs.getInt("animal_id"));
                    item.put("data", rs.getString("data"));
                    item.put("peso", rs.getDouble("peso_kg"));
                    item.put("observacoes", rs.getString("observacoes"));
                    lista.add(item);
                }
            }
        }
        return lista;
    }

    /**
     * Remove uma pesagem garantindo pelo {@code USING animais} que pertence ao usuário.
     */
    public boolean remover(int id, int usuarioId) throws SQLException {
        String sql = """
                DELETE FROM pesagens p
                USING animais a
                WHERE p.id = ? AND p.animal_id = a.id AND a.usuario_id = ?
                """;

        try (Connection conn = Conexao.conectar();
             PreparedStatement ps = conn.prepareStatement(sql)) {

            ps.setInt(1, id);
            ps.setInt(2, usuarioId);
            return ps.executeUpdate() > 0;
        }
    }
}