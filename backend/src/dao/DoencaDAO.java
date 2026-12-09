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
 * Acesso à tabela {@code doencas} (registro clínico, listagem por usuário e remoção).
 */
public class DoencaDAO {

    /**
     * Cadastra um registro de doença para o {@code animalId} informado e devolve o ID gerado.
     */
    public int cadastrar(int animalId, String nome, String data, String gravidade,
                         String sintomas, String diagnostico, String situacao,
                         String recuperacao, String tratamento, String responsavel)
            throws SQLException {

        String sql = """
                INSERT INTO doencas
                    (animal_id, nome, data_identificacao, gravidade, sintomas, diagnostico,
                     situacao, data_recuperacao, tratamento, responsavel)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                RETURNING id
                """;

        try (Connection conn = Conexao.conectar();
             PreparedStatement ps = conn.prepareStatement(sql)) {

            ps.setInt(1, animalId);
            ps.setString(2, nome);
            ps.setDate(3, Date.valueOf(data));
            ps.setString(4, gravidade);
            ps.setString(5, sintomas);
            ps.setString(6, textoOuNull(diagnostico));
            ps.setString(7, situacao);
            setDataOpcional(ps, 8, recuperacao);
            ps.setString(9, textoOuNull(tratamento));
            ps.setString(10, responsavel);

            try (ResultSet rs = ps.executeQuery()) {
                rs.next();
                return rs.getInt("id");
            }
        }
    }

    /**
     * Lista todas as doenças dos animais pertencentes ao {@code usuarioId}.
     */
    public List<Map<String, Object>> listar(int usuarioId) throws SQLException {
        // JOIN com animais para filtrar apenas registros do rebanho do usuário.
        String sql = """
                SELECT d.id, d.animal_id, d.nome, d.data_identificacao, d.gravidade,
                       d.sintomas, d.diagnostico, d.situacao, d.data_recuperacao,
                       d.tratamento, d.responsavel
                FROM doencas d
                JOIN animais a ON a.id = d.animal_id
                WHERE a.usuario_id = ?
                ORDER BY d.id DESC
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
                    item.put("nome", rs.getString("nome"));
                    item.put("data", rs.getString("data_identificacao"));
                    item.put("gravidade", rs.getString("gravidade"));
                    item.put("sintomas", rs.getString("sintomas"));
                    item.put("diagnostico", rs.getString("diagnostico"));
                    item.put("situacao", rs.getString("situacao"));
                    item.put("recuperacao", rs.getString("data_recuperacao"));
                    item.put("tratamento", rs.getString("tratamento"));
                    item.put("responsavel", rs.getString("responsavel"));
                    lista.add(item);
                }
            }
        }
        return lista;
    }

    /**
     * Remove um registro de doença garantindo pelo {@code USING animais} que é do usuário.
     */
    public boolean remover(int id, int usuarioId) throws SQLException {
        String sql = """
                DELETE FROM doencas d
                USING animais a
                WHERE d.id = ? AND d.animal_id = a.id AND a.usuario_id = ?
                """;

        try (Connection conn = Conexao.conectar();
             PreparedStatement ps = conn.prepareStatement(sql)) {

            ps.setInt(1, id);
            ps.setInt(2, usuarioId);
            return ps.executeUpdate() > 0;
        }
    }

    private void setDataOpcional(PreparedStatement ps, int pos, String data) throws SQLException {
        if (data == null || data.isBlank()) {
            ps.setNull(pos, Types.DATE);
        } else {
            ps.setDate(pos, Date.valueOf(data));
        }
    }

    private String textoOuNull(String valor) {
        return (valor == null || valor.isBlank()) ? null : valor.trim();
    }
}