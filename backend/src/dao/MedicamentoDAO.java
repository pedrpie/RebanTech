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
 * Acesso à tabela {@code medicamentos} (aplicações, períodos de carência, listagem e remoção).
 */
public class MedicamentoDAO {

    /**
     * Cadastra um medicamento aplicado ao {@code animalId} e devolve o ID gerado.
     */
    public int cadastrar(int animalId, String nome, String finalidade, String dose,
                         String via, String frequencia, String inicio, String fim,
                         Integer carenciaCarne, Integer carenciaLeite,
                         String veterinario, String responsavel, String observacoes)
            throws SQLException {

        String sql = """
                INSERT INTO medicamentos
                    (animal_id, nome, finalidade, dose, via, frequencia, data_inicio,
                     data_ultima_aplicacao, carencia_carne_dias, carencia_leite_dias,
                     veterinario, responsavel, observacoes)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                RETURNING id
                """;

        try (Connection conn = Conexao.conectar();
             PreparedStatement ps = conn.prepareStatement(sql)) {

            ps.setInt(1, animalId);
            ps.setString(2, nome);
            ps.setString(3, finalidade);
            ps.setString(4, dose);
            ps.setString(5, via);
            ps.setString(6, frequencia);
            ps.setDate(7, Date.valueOf(inicio));
            setDataOpcional(ps, 8, fim);
            setIntOpcional(ps, 9, carenciaCarne);
            setIntOpcional(ps, 10, carenciaLeite);
            ps.setString(11, textoOuNull(veterinario));
            ps.setString(12, responsavel);
            ps.setString(13, textoOuNull(observacoes));

            try (ResultSet rs = ps.executeQuery()) {
                rs.next();
                return rs.getInt("id");
            }
        }
    }

    /**
     * Lista todos os medicamentos aplicados aos animais do {@code usuarioId}.
     */
    public List<Map<String, Object>> listar(int usuarioId) throws SQLException {
        String sql = """
                SELECT m.id, m.animal_id, m.nome, m.finalidade, m.dose, m.via,
                       m.frequencia, m.data_inicio, m.data_ultima_aplicacao,
                       m.carencia_carne_dias, m.carencia_leite_dias,
                       m.veterinario, m.responsavel, m.observacoes
                FROM medicamentos m
                JOIN animais a ON a.id = m.animal_id
                WHERE a.usuario_id = ?
                ORDER BY m.id DESC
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
                    item.put("finalidade", rs.getString("finalidade"));
                    item.put("dose", rs.getString("dose"));
                    item.put("via", rs.getString("via"));
                    item.put("frequencia", rs.getString("frequencia"));
                    item.put("inicio", rs.getString("data_inicio"));
                    item.put("fim", rs.getString("data_ultima_aplicacao"));
                    // Usa getObject(..., Integer.class) para preservar NULL sem virar 0 no cálculo de carência.
                    item.put("carenciaCarne", rs.getObject("carencia_carne_dias", Integer.class));
                    item.put("carenciaLeite", rs.getObject("carencia_leite_dias", Integer.class));
                    item.put("veterinario", rs.getString("veterinario"));
                    item.put("responsavel", rs.getString("responsavel"));
                    item.put("observacoes", rs.getString("observacoes"));
                    lista.add(item);
                }
            }
        }
        return lista;
    }

    /**
     * Remove um medicamento garantindo pelo {@code USING animais} que pertence ao usuário.
     */
    public boolean remover(int id, int usuarioId) throws SQLException {
        String sql = """
                DELETE FROM medicamentos m
                USING animais a
                WHERE m.id = ? AND m.animal_id = a.id AND a.usuario_id = ?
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

    private void setIntOpcional(PreparedStatement ps, int pos, Integer valor) throws SQLException {
        if (valor == null) {
            ps.setNull(pos, Types.INTEGER);
        } else {
            ps.setInt(pos, valor);
        }
    }

    private String textoOuNull(String valor) {
        return (valor == null || valor.isBlank()) ? null : valor.trim();
    }
}